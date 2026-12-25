#pragma once

#include "arena.hpp"

struct HeapSlot
{
    f64 distance;
    u32 node;
    u32 unused;
};
static_assert(sizeof(HeapSlot) == 16);

template <u32 Arity>
class IndexedHeap
{
    static_assert(Arity >= 2);

public:
    static constexpr u32 FamilyBytes = Arity * sizeof(HeapSlot);

    [[nodiscard]] bool prepare(Arena &arena, u32 nodeCount, u32, const f64 *) noexcept
    {
        HeapSlot *const block = arena.allocate<HeapSlot>(u64{nodeCount} + Arity, CacheLine);
        positions_ = arena.allocate<u32>(nodeCount);
        if (!block || !positions_)
            return false;

        slots_ = block + Arity - 1;
        for (u32 node = 0; node < nodeCount; ++node)
            positions_[node] = Absent;
        return true;
    }

    void pushOrDecrease(u32 node, f64 distance) noexcept
    {
        const u32 known = positions_[node];
        siftUp(known == Absent ? size_++ : known, {distance, node, 0});
    }

    [[nodiscard]] bool pop(u32 &node) noexcept
    {
        if (size_ == 0)
            return false;

        node = slots_[0].node;
        positions_[node] = Absent;
        if (--size_ > 0)
            siftDown(slots_[size_]);
        return true;
    }

    [[nodiscard]] u32 size() const noexcept { return size_; }
    [[nodiscard]] const HeapSlot *slots() const noexcept { return slots_; }

private:
    static constexpr u32 Absent = ~u32{0};

    void place(u32 slot, const HeapSlot &entry) noexcept
    {
        slots_[slot] = entry;
        positions_[entry.node] = slot;
    }

    void siftUp(u32 slot, HeapSlot entry) noexcept
    {
        while (slot > 0)
        {
            const u32 parent = (slot - 1) / Arity;
            if (slots_[parent].distance <= entry.distance)
                break;
            place(slot, slots_[parent]);
            slot = parent;
        }
        place(slot, entry);
    }

    void siftDown(HeapSlot entry) noexcept
    {
        u32 slot = 0;
        for (;;)
        {
            const u32 first = slot * Arity + 1;
            if (first >= size_)
                break;

            const u32 last = first + Arity < size_ ? first + Arity : size_;
            u32 nearest = first;
            for (u32 child = first + 1; child < last; ++child)
                if (slots_[child].distance < slots_[nearest].distance)
                    nearest = child;

            if (slots_[nearest].distance >= entry.distance)
                break;
            place(slot, slots_[nearest]);
            slot = nearest;
        }
        place(slot, entry);
    }

    HeapSlot *slots_ = nullptr;
    u32 *positions_ = nullptr;
    u32 size_ = 0;
};

static_assert(IndexedHeap<4>::FamilyBytes == CacheLine);

class LazyBinaryHeap
{
public:
    [[nodiscard]] bool prepare(Arena &arena, u32, u32 arcCount, const f64 *distances) noexcept
    {
        slots_ = arena.allocate<HeapSlot>(u64{arcCount} + 1);
        distances_ = distances;
        return slots_ != nullptr;
    }

    void pushOrDecrease(u32 node, f64 distance) noexcept
    {
        u32 slot = size_++;
        while (slot > 0)
        {
            const u32 parent = (slot - 1) / 2;
            if (slots_[parent].distance <= distance)
                break;
            slots_[slot] = slots_[parent];
            slot = parent;
        }
        slots_[slot] = {distance, node, 0};
    }

    [[nodiscard]] bool pop(u32 &node) noexcept
    {
        while (size_ > 0)
        {
            const HeapSlot top = slots_[0];
            removeTop();
            if (top.distance <= distances_[top.node])
            {
                node = top.node;
                return true;
            }
        }
        return false;
    }

    [[nodiscard]] u32 size() const noexcept { return size_; }
    [[nodiscard]] const HeapSlot *slots() const noexcept { return slots_; }

private:
    void removeTop() noexcept
    {
        const HeapSlot entry = slots_[--size_];
        u32 slot = 0;
        for (;;)
        {
            u32 child = slot * 2 + 1;
            if (child >= size_)
                break;
            if (child + 1 < size_ && slots_[child + 1].distance < slots_[child].distance)
                ++child;
            if (slots_[child].distance >= entry.distance)
                break;
            slots_[slot] = slots_[child];
            slot = child;
        }
        slots_[slot] = entry;
    }

    HeapSlot *slots_ = nullptr;
    const f64 *distances_ = nullptr;
    u32 size_ = 0;
};
