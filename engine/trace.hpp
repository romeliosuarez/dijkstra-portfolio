#pragma once

#include "heap.hpp"

enum class StepKind : u8
{
    Settle,
    Improve,
    Keep
};

struct Step
{
    f64 distance;
    f64 known;
    u32 from;
    u32 to;
    u32 heapStart;
    u16 heapSize;
    StepKind kind;
    u8 unused;
};
static_assert(sizeof(Step) == CacheLine / 2);
static_assert(offsetof(Step, heapStart) == 24 && offsetof(Step, kind) == 30);

struct Counter
{
    u32 count = 0;

    void settled(u32, u32, f64) noexcept { ++count; }
    void improved(u32, u32, f64, f64) noexcept {}
    void kept(u32, u32, f64, f64) noexcept {}
};

template <typename Heap>
class Recorder
{
public:
    Recorder(Arena &arena, const Heap &heap, Step *steps) noexcept : arena_(arena), heap_(heap), steps_(steps) {}

    void settled(u32 node, u32 parent, f64 distance) noexcept
    {
        ++settledCount_;
        record(StepKind::Settle, parent, node, distance, distance);
    }
    void improved(u32 from, u32 to, f64 distance, f64 known) noexcept { record(StepKind::Improve, from, to, distance, known); }
    void kept(u32 from, u32 to, f64 distance, f64 known) noexcept { record(StepKind::Keep, from, to, distance, known); }

    [[nodiscard]] u32 count() const noexcept { return count_; }
    [[nodiscard]] u32 settledCount() const noexcept { return settledCount_; }
    [[nodiscard]] bool complete() const noexcept { return complete_; }

private:
    void record(StepKind kind, u32 from, u32 to, f64 distance, f64 known) noexcept
    {
        const u16 size = static_cast<u16>(heap_.size());
        u16 *const copy = arena_.allocate<u16>(size);
        if (!copy)
        {
            complete_ = false;
            return;
        }
        for (u16 i = 0; i < size; ++i)
            copy[i] = static_cast<u16>(heap_.slots()[i].node);

        const u32 address = static_cast<u32>(reinterpret_cast<std::uintptr_t>(copy));
        steps_[count_++] = {distance, known, from, to, address, size, kind, 0};
    }

    Arena &arena_;
    const Heap &heap_;
    Step *steps_;
    u32 count_ = 0;
    u32 settledCount_ = 0;
    bool complete_ = true;
};
