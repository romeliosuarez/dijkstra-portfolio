#pragma once

#include "arena.hpp"

struct EdgeInput
{
    u32 from;
    u32 to;
    f64 weight;
};
static_assert(sizeof(EdgeInput) == 16);

enum class BuildStatus : u32
{
    Ok,
    OutOfMemory,
    InvalidNode,
    InvalidWeight
};

struct Graph
{
    u32 nodeCount = 0;
    u32 arcCount = 0;
    u32 *offsets = nullptr;
    u32 *targets = nullptr;
    f64 *weights = nullptr;
};

[[nodiscard]] inline BuildStatus buildGraph(Graph &graph, Arena &arena, const EdgeInput *edges, u32 edgeCount, u32 nodeCount,
                                            bool directed) noexcept
{
    for (u32 i = 0; i < edgeCount; ++i)
    {
        if (edges[i].from >= nodeCount || edges[i].to >= nodeCount)
            return BuildStatus::InvalidNode;
        if (!(edges[i].weight >= 0.0 && edges[i].weight < Infinity))
            return BuildStatus::InvalidWeight;
    }

    graph.nodeCount = nodeCount;
    graph.arcCount = directed ? edgeCount : edgeCount * 2;
    graph.offsets = arena.allocate<u32>(u64{nodeCount} + 2);
    graph.targets = arena.allocate<u32>(graph.arcCount);
    graph.weights = arena.allocate<f64>(graph.arcCount);
    if (!graph.offsets || !graph.targets || !graph.weights)
        return BuildStatus::OutOfMemory;

    for (u32 i = 0; i < nodeCount + 2; ++i)
        graph.offsets[i] = 0;

    u32 *const next = graph.offsets + 1;
    for (u32 i = 0; i < edgeCount; ++i)
    {
        ++next[edges[i].from + 1];
        if (!directed)
            ++next[edges[i].to + 1];
    }
    for (u32 node = 0; node < nodeCount; ++node)
        next[node + 1] += next[node];

    const auto place = [&graph, next](u32 from, u32 to, f64 weight) {
        const u32 slot = next[from]++;
        graph.targets[slot] = to;
        graph.weights[slot] = weight;
    };
    for (u32 i = 0; i < edgeCount; ++i)
    {
        place(edges[i].from, edges[i].to, edges[i].weight);
        if (!directed)
            place(edges[i].to, edges[i].from, edges[i].weight);
    }
    return BuildStatus::Ok;
}
