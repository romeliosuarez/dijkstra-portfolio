#pragma once

#include "dijkstra.hpp"
#include "trace.hpp"

enum class SearchStatus : u32
{
    Found,
    Unreachable,
    InvalidNode,
    OutOfMemory
};

enum class HeapKind : u32
{
    LazyBinary,
    IndexedBinary,
    IndexedQuad,
    IndexedOct
};

struct Result
{
    f64 distance;
    SearchStatus status;
    u32 pathLength;
    const u32 *path;
    u32 stepCount;
    const Step *steps;
    u32 bytesUsed;
    u32 settled;
};
#ifdef __wasm__
static_assert(sizeof(Result) == 40);
#endif

class Engine
{
public:
    [[nodiscard]] EdgeInput *reserveEdges(u32 count) noexcept;
    [[nodiscard]] BuildStatus build(u32 nodeCount, u32 edgeCount, bool directed) noexcept;
    [[nodiscard]] BuildStatus buildGrid(u32 side, u32 seed) noexcept;

    SearchStatus solve(u32 start, u32 end, HeapKind kind = HeapKind::IndexedQuad) noexcept;
    SearchStatus trace(u32 start, u32 end) noexcept;

    [[nodiscard]] const Result &result() const noexcept { return result_; }
    [[nodiscard]] const Graph &graph() const noexcept { return graph_; }

private:
    [[nodiscard]] bool prepareTables(Tables &tables) noexcept;
    [[nodiscard]] bool begin(u32 start, u32 end) noexcept;
    SearchStatus finish(const Tables &tables, u32 end) noexcept;
    SearchStatus fail(SearchStatus status) noexcept;

    template <typename Heap>
    SearchStatus solveWith(u32 start, u32 end) noexcept;

    Arena arena_;
    Arena::Mark afterGraph_ = 0;
    const EdgeInput *edges_ = nullptr;
    Graph graph_;
    Result result_{};
};
