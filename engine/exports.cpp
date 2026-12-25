#include "engine.hpp"

#define WASM_EXPORT(name) extern "C" __attribute__((export_name(#name)))

namespace
{
constinit Engine *engine = nullptr;
alignas(Engine) unsigned char storage[sizeof(Engine)];
}

inline void *operator new(std::size_t, void *place) noexcept
{
    return place;
}

WASM_EXPORT(start_engine) void startEngine()
{
    engine = new (storage) Engine();
}

WASM_EXPORT(reserve_edges) EdgeInput *reserveEdges(u32 count)
{
    return engine->reserveEdges(count);
}

WASM_EXPORT(build_graph) BuildStatus buildGraphFromEdges(u32 nodeCount, u32 edgeCount, u32 directed)
{
    return engine->build(nodeCount, edgeCount, directed != 0);
}

WASM_EXPORT(build_grid) BuildStatus buildGrid(u32 side, u32 seed)
{
    return engine->buildGrid(side, seed);
}

WASM_EXPORT(solve) SearchStatus solve(u32 start, u32 end, u32 heapKind)
{
    return engine->solve(start, end, static_cast<HeapKind>(heapKind));
}

WASM_EXPORT(trace) SearchStatus trace(u32 start, u32 end)
{
    return engine->trace(start, end);
}

WASM_EXPORT(result) const Result *result()
{
    return &engine->result();
}
