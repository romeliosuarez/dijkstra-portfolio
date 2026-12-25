#include "../engine.hpp"

#include <algorithm>
#include <cmath>
#include <iostream>
#include <memory>
#include <random>
#include <string>
#include <vector>

namespace
{
int passed = 0;
int failed = 0;

void check(const std::string &name, bool condition)
{
    condition ? ++passed : ++failed;
    if (!condition)
        std::cerr << "FAIL  " << name << '\n';
}

constexpr HeapKind AllHeaps[] = {HeapKind::LazyBinary, HeapKind::IndexedBinary, HeapKind::IndexedQuad, HeapKind::IndexedOct};

BuildStatus load(Engine &engine, u32 nodeCount, const std::vector<EdgeInput> &edges, bool directed)
{
    EdgeInput *const memory = engine.reserveEdges(static_cast<u32>(edges.size()));
    std::copy(edges.begin(), edges.end(), memory);
    return engine.build(nodeCount, static_cast<u32>(edges.size()), directed);
}

std::vector<u32> pathOf(const Engine &engine)
{
    const Result &result = engine.result();
    return {result.path, result.path + result.pathLength};
}

const std::vector<EdgeInput> Sample = {{0, 1, 4}, {0, 2, 2}, {1, 2, 1}, {1, 3, 5}, {2, 3, 8}, {2, 4, 10}, {3, 5, 2}, {4, 5, 3}, {0, 4, 7}};

void testSample(Engine &engine)
{
    check("builds", load(engine, 6, Sample, true) == BuildStatus::Ok);
    for (const HeapKind kind : AllHeaps)
    {
        check("sample found", engine.solve(0, 5, kind) == SearchStatus::Found);
        check("sample distance", engine.result().distance == 10.0);
        check("sample path", pathOf(engine) == std::vector<u32>({0, 4, 5}));
        check("one way", engine.solve(5, 0, kind) == SearchStatus::Unreachable);
    }
    check("undirected builds", load(engine, 6, Sample, false) == BuildStatus::Ok);
    check("both ways", engine.solve(5, 0) == SearchStatus::Found && engine.result().distance == 10.0);
    check("start is end", engine.solve(2, 2) == SearchStatus::Found && engine.result().distance == 0.0 && pathOf(engine).size() == 1);
}

void testInvalidInput(Engine &engine)
{
    check("rejects node out of range", load(engine, 2, {{0, 2, 1}}, true) == BuildStatus::InvalidNode);
    check("rejects negative weight", load(engine, 2, {{0, 1, -1}}, true) == BuildStatus::InvalidWeight);
    check("rejects NaN", load(engine, 2, {{0, 1, std::nan("")}}, true) == BuildStatus::InvalidWeight);
    check("rejects infinity", load(engine, 2, {{0, 1, Infinity}}, true) == BuildStatus::InvalidWeight);
    check("failed build leaves no graph", engine.solve(0, 1) == SearchStatus::InvalidNode);
    check("zero weight is valid", load(engine, 2, {{0, 1, 0}}, true) == BuildStatus::Ok);
    check("search out of range", engine.solve(0, 2) == SearchStatus::InvalidNode && engine.trace(7, 0) == SearchStatus::InvalidNode);
    check("empty graph", load(engine, 0, {}, true) == BuildStatus::Ok && engine.solve(0, 0) == SearchStatus::InvalidNode);
}

void testArena()
{
    Arena arena;
    check("first block", arena.allocate<u8>(3) != nullptr);
    const Arena::Mark mark = arena.mark();
    const f64 *const aligned = arena.allocate<f64>(1);
    check("natural alignment", reinterpret_cast<std::uintptr_t>(aligned) % alignof(f64) == 0);
    const HeapSlot *const line = arena.allocate<HeapSlot>(4, CacheLine);
    check("cache line alignment", reinterpret_cast<std::uintptr_t>(line) % CacheLine == 0);
    arena.rewind(mark);
    check("rewind", arena.bytesUsed() == 3);
    check("refuses impossible sizes", arena.allocate<f64>(u64{1} << 40) == nullptr);
}

template <u32 Arity>
void testHeap()
{
    std::mt19937 random(Arity);
    constexpr u32 Size = 400;
    Arena arena;
    IndexedHeap<Arity> heap;
    std::vector<f64> keys(Size, Infinity);
    check("heap prepares", heap.prepare(arena, Size, 0, keys.data()));
    if constexpr (IndexedHeap<Arity>::FamilyBytes % CacheLine == 0)
        check("families start on a cache line", reinterpret_cast<std::uintptr_t>(heap.slots() + 1) % CacheLine == 0);

    for (int i = 0; i < 5000; ++i)
    {
        const u32 node = std::uniform_int_distribution<u32>(0, Size - 1)(random);
        const f64 key = std::uniform_int_distribution<int>(0, 100000)(random);
        if (key >= keys[node])
            continue;
        keys[node] = key;
        heap.pushOrDecrease(node, key);
    }

    std::vector<f64> expected;
    std::copy_if(keys.begin(), keys.end(), std::back_inserter(expected), [](f64 key) { return key != Infinity; });
    std::sort(expected.begin(), expected.end());
    check("one slot per node", heap.size() == expected.size());

    std::vector<f64> popped;
    u32 node = 0;
    while (heap.pop(node))
        popped.push_back(keys[node]);
    check("pops in order", popped == expected);
}

void testTrace(Engine &engine)
{
    check("trace builds", load(engine, 6, Sample, true) == BuildStatus::Ok);
    check("trace found", engine.trace(0, 5) == SearchStatus::Found);
    const Result &result = engine.result();
    check("trace ends at the goal", result.steps[result.stepCount - 1].to == 5 && result.steps[result.stepCount - 1].kind == StepKind::Settle);
    u32 settleSteps = 0;
    for (u32 i = 0; i < result.stepCount; ++i)
        settleSteps += result.steps[i].kind == StepKind::Settle ? 1 : 0;
    check("trace counts settled nodes", result.settled == settleSteps && settleSteps == 6);
    check("trace starts at the origin", result.steps[0].to == 0 && result.steps[0].from == NoNode && result.steps[0].heapSize == 0);
    check("improve remembers the old distance", result.steps[1].kind == StepKind::Improve && result.steps[1].known == Infinity);
    check("improve sees the pushed node", result.steps[1].heapSize == 1);
}

void testAgainstBellmanFord(Engine &engine)
{
    std::mt19937 random(1956);
    for (int round = 0; round < 400; ++round)
    {
        const u32 size = std::uniform_int_distribution<u32>(2, 40)(random);
        const u32 edgeCount = std::uniform_int_distribution<u32>(0, size * 4)(random);
        const bool directed = round % 2 == 0;
        std::uniform_int_distribution<u32> anyNode(0, size - 1);
        std::uniform_int_distribution<int> anyWeight(0, 60);

        std::vector<EdgeInput> edges;
        for (u32 i = 0; i < edgeCount; ++i)
            edges.push_back({anyNode(random), anyNode(random), static_cast<f64>(anyWeight(random))});
        check("random builds", load(engine, size, edges, directed) == BuildStatus::Ok);

        const u32 start = anyNode(random);
        std::vector<f64> expected(size, Infinity);
        expected[start] = 0.0;
        for (u32 pass = 0; pass < size; ++pass)
            for (const EdgeInput &edge : edges)
            {
                expected[edge.to] = std::min(expected[edge.to], expected[edge.from] + edge.weight);
                if (!directed)
                    expected[edge.from] = std::min(expected[edge.from], expected[edge.to] + edge.weight);
            }

        for (u32 end = 0; end < size; ++end)
        {
            for (const HeapKind kind : AllHeaps)
            {
                const SearchStatus status = engine.solve(start, end, kind);
                check("random status", (status == SearchStatus::Found) == (expected[end] != Infinity));
                if (status == SearchStatus::Found)
                    check("random distance", engine.result().distance == expected[end]);
            }

            if (engine.trace(start, end) != SearchStatus::Found)
                continue;
            const Result &result = engine.result();
            check("trace distance", result.distance == expected[end]);
            f64 last = 0.0;
            bool ordered = true;
            bool fits = true;
            for (u32 i = 0; i < result.stepCount; ++i)
            {
                fits = fits && result.steps[i].heapSize <= size;
                if (result.steps[i].kind != StepKind::Settle)
                    continue;
                ordered = ordered && result.steps[i].distance >= last;
                last = result.steps[i].distance;
            }
            check("settles in order", ordered);
            check("heap never outgrows the graph", fits);
        }
    }
}

void testGrid(Engine &engine)
{
    check("grid builds", engine.buildGrid(300, 1956) == BuildStatus::Ok);
    check("grid size", engine.graph().nodeCount == 90000 && engine.graph().arcCount == 4 * 300 * 299);
    f64 distance = 0.0;
    for (const HeapKind kind : AllHeaps)
    {
        check("grid found", engine.solve(0, 89999, kind) == SearchStatus::Found);
        check("grid settles most nodes", engine.result().settled > 80000 && engine.result().settled <= 90000);
        check("heaps agree", distance == 0.0 || engine.result().distance == distance);
        distance = engine.result().distance;
    }
    check("too large to trace", engine.trace(0, 1) == SearchStatus::InvalidNode);
    check("empty grid", engine.buildGrid(0, 1) == BuildStatus::Ok);
}
}

int main()
{
    const auto engine = std::make_unique<Engine>();
    testArena();
    testHeap<2>();
    testHeap<3>();
    testHeap<4>();
    testHeap<8>();
    testSample(*engine);
    testInvalidInput(*engine);
    testTrace(*engine);
    testAgainstBellmanFord(*engine);
    testGrid(*engine);

    std::cout << passed << " passed, " << failed << " failed\n";
    return failed == 0 ? 0 : 1;
}
