// A second translation unit that includes the header. The test program links it with
// test_island_kennitala.cpp, which proves that every function in the header is inline: a function that
// is not would be defined twice and fail to link.

#include <publicprojects/island_kennitala.hpp>

#include <string_view>

bool second_unit_is_valid(std::string_view value);

bool second_unit_is_valid(std::string_view value) {
    return publicprojects::island_kennitala::is_valid(value);
}
