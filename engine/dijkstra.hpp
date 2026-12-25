#pragma once

#include "graph.hpp"
#include "heap.hpp"

struct Tables
{
    f64 *distance = nullptr;
    u32 *parent = nullptr;
};

template <typename Heap, typename Observer>
void search(const Graph &graph, Heap &heap, Tables tables, u32 start, u32 end, Observer &&observer) noexcept
{
    tables.distance[start] = 0.0;
    heap.pushOrDecrease(start, 0.0);

    u32 node = start;
    while (heap.pop(node))
    {
        const f64 base = tables.distance[node];
        observer.settled(node, tables.parent[node], base);
        if (node == end)
            return;

        for (u32 arc = graph.offsets[node]; arc < graph.offsets[node + 1]; ++arc)
        {
            const u32 target = graph.targets[arc];
            const f64 known = tables.distance[target];
            const f64 candidate = base + graph.weights[arc];

            if (candidate >= known)
            {
                observer.kept(node, target, candidate, known);
                continue;
            }

            tables.distance[target] = candidate;
            tables.parent[target] = node;
            heap.pushOrDecrease(target, candidate);
            observer.improved(node, target, candidate, known);
        }
    }
}
