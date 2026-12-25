#include "engine.hpp"

EdgeInput *Engine::reserveEdges(u32 count) noexcept
{
    arena_.reset();
    graph_ = {};
    EdgeInput *const edges = arena_.allocate<EdgeInput>(count);
    edges_ = edges;
    return edges;
}

BuildStatus Engine::build(u32 nodeCount, u32 edgeCount, bool directed) noexcept
{
    const BuildStatus status = buildGraph(graph_, arena_, edges_, edgeCount, nodeCount, directed);
    if (status != BuildStatus::Ok)
        graph_ = {};
    afterGraph_ = arena_.mark();
    return status;
}

BuildStatus Engine::buildGrid(u32 side, u32 seed) noexcept
{
    const u32 edgeCount = side > 0 ? 2 * side * (side - 1) : 0;
    EdgeInput *edge = reserveEdges(edgeCount);
    if (!edge)
        return BuildStatus::OutOfMemory;

    u32 state = seed | 1;
    const auto randomWeight = [&state] {
        state ^= state << 13;
        state ^= state >> 17;
        state ^= state << 5;
        return static_cast<f64>(1 + state % 1000);
    };

    for (u32 row = 0; row < side; ++row)
        for (u32 column = 0; column < side; ++column)
        {
            const u32 node = row * side + column;
            if (column + 1 < side)
                *edge++ = {node, node + 1, randomWeight()};
            if (row + 1 < side)
                *edge++ = {node, node + side, randomWeight()};
        }
    return build(side * side, edgeCount, false);
}

SearchStatus Engine::solve(u32 start, u32 end, HeapKind kind) noexcept
{
    switch (kind)
    {
    case HeapKind::LazyBinary:
        return solveWith<LazyBinaryHeap>(start, end);
    case HeapKind::IndexedBinary:
        return solveWith<IndexedHeap<2>>(start, end);
    case HeapKind::IndexedOct:
        return solveWith<IndexedHeap<8>>(start, end);
    case HeapKind::IndexedQuad:
        break;
    }
    return solveWith<IndexedHeap<4>>(start, end);
}

SearchStatus Engine::trace(u32 start, u32 end) noexcept
{
    if (!begin(start, end) || graph_.nodeCount > std::numeric_limits<u16>::max())
        return fail(SearchStatus::InvalidNode);

    Tables tables;
    IndexedHeap<4> heap;
    Step *const steps = arena_.allocate<Step>(u64{graph_.nodeCount} + graph_.arcCount, CacheLine);
    if (!steps || !prepareTables(tables) || !heap.prepare(arena_, graph_.nodeCount, graph_.arcCount, tables.distance))
        return fail(SearchStatus::OutOfMemory);

    Recorder recorder(arena_, heap, steps);
    search(graph_, heap, tables, start, end, recorder);
    if (!recorder.complete())
        return fail(SearchStatus::OutOfMemory);

    result_.steps = steps;
    result_.stepCount = recorder.count();
    result_.settled = recorder.settledCount();
    return finish(tables, end);
}

template <typename Heap>
SearchStatus Engine::solveWith(u32 start, u32 end) noexcept
{
    if (!begin(start, end))
        return fail(SearchStatus::InvalidNode);

    Tables tables;
    Heap heap;
    if (!prepareTables(tables) || !heap.prepare(arena_, graph_.nodeCount, graph_.arcCount, tables.distance))
        return fail(SearchStatus::OutOfMemory);

    Counter counter;
    search(graph_, heap, tables, start, end, counter);
    result_.settled = counter.count;
    return finish(tables, end);
}

bool Engine::begin(u32 start, u32 end) noexcept
{
    result_ = {};
    arena_.rewind(afterGraph_);
    return start < graph_.nodeCount && end < graph_.nodeCount;
}

bool Engine::prepareTables(Tables &tables) noexcept
{
    tables.distance = arena_.allocate<f64>(graph_.nodeCount);
    tables.parent = arena_.allocate<u32>(graph_.nodeCount);
    if (!tables.distance || !tables.parent)
        return false;

    for (u32 node = 0; node < graph_.nodeCount; ++node)
    {
        tables.distance[node] = Infinity;
        tables.parent[node] = NoNode;
    }
    return true;
}

SearchStatus Engine::finish(const Tables &tables, u32 end) noexcept
{
    if (tables.distance[end] == Infinity)
        return fail(SearchStatus::Unreachable);

    u32 length = 0;
    for (u32 node = end; node != NoNode; node = tables.parent[node])
        ++length;

    u32 *const path = arena_.allocate<u32>(length);
    if (!path)
        return fail(SearchStatus::OutOfMemory);

    u32 slot = length;
    for (u32 node = end; node != NoNode; node = tables.parent[node])
        path[--slot] = node;

    result_.distance = tables.distance[end];
    result_.path = path;
    result_.pathLength = length;
    result_.bytesUsed = arena_.bytesUsed();
    result_.status = SearchStatus::Found;
    return result_.status;
}

SearchStatus Engine::fail(SearchStatus status) noexcept
{
    result_.status = status;
    result_.bytesUsed = arena_.bytesUsed();
    return status;
}
