#pragma once

#include <cstddef>
#include <cstdint>
#include <limits>

using u8 = std::uint8_t;
using u16 = std::uint16_t;
using u32 = std::uint32_t;
using u64 = std::uint64_t;
using f64 = double;

inline constexpr f64 Infinity = std::numeric_limits<f64>::infinity();
inline constexpr u32 NoNode = ~u32{0};
inline constexpr std::size_t CacheLine = 64;
