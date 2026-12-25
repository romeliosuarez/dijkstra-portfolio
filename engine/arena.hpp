#pragma once

#include "types.hpp"

#include <type_traits>

#ifndef __wasm__
#include <cstdlib>
#endif

class Arena
{
public:
    using Mark = std::uintptr_t;

    template <typename T>
    [[nodiscard]] T *allocate(u64 count, std::size_t alignment = alignof(T)) noexcept
    {
        static_assert(std::is_trivially_destructible_v<T>);

        const std::uintptr_t start = (cursor_ + alignment - 1) & ~(static_cast<std::uintptr_t>(alignment) - 1);
        const u64 end = static_cast<u64>(start) + count * sizeof(T);
        if (end > limit_ && !growTo(end))
            return nullptr;

        cursor_ = static_cast<std::uintptr_t>(end);
        return reinterpret_cast<T *>(start);
    }

    [[nodiscard]] Mark mark() const noexcept { return cursor_; }
    void rewind(Mark mark) noexcept { cursor_ = mark; }
    void reset() noexcept { cursor_ = base_; }
    [[nodiscard]] u32 bytesUsed() const noexcept { return static_cast<u32>(cursor_ - base_); }

private:
#ifdef __wasm__
    static constexpr u64 PageSize = 65536;

    static std::uintptr_t begin() noexcept
    {
        extern unsigned char __heap_base;
        return reinterpret_cast<std::uintptr_t>(&__heap_base);
    }

    static u64 capacity() noexcept { return __builtin_wasm_memory_size(0) * PageSize; }

    bool growTo(u64 end) noexcept
    {
        const u64 missing = end - limit_;
        const u64 pages = (missing + PageSize - 1) / PageSize;
        if (pages > 65536 || __builtin_wasm_memory_grow(0, static_cast<std::size_t>(pages)) == static_cast<std::size_t>(-1))
            return false;
        limit_ = capacity();
        return true;
    }
#else
    static constexpr u64 NativeCapacity = u64{512} << 20;

    static std::uintptr_t begin() noexcept
    {
        static void *const block = std::malloc(NativeCapacity);
        return reinterpret_cast<std::uintptr_t>(block);
    }

    static u64 capacity() noexcept { return begin() + NativeCapacity; }
    bool growTo(u64) noexcept { return false; }
#endif

    std::uintptr_t base_ = begin();
    std::uintptr_t cursor_ = base_;
    u64 limit_ = capacity();
};
