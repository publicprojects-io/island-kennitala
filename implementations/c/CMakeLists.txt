# An alternative to the Makefile:
#   cmake -S . -B build/cmake && cmake --build build/cmake && ctest --test-dir build/cmake
cmake_minimum_required(VERSION 3.16)
project(island_kennitala LANGUAGES C)

set(CMAKE_C_STANDARD 11)
set(CMAKE_C_STANDARD_REQUIRED ON)
set(CMAKE_C_EXTENSIONS OFF)

add_library(island_kennitala STATIC src/island_kennitala.c)
target_include_directories(island_kennitala PUBLIC ${CMAKE_CURRENT_SOURCE_DIR}/include)
if(NOT MSVC)
  target_compile_options(island_kennitala PRIVATE -Wall -Wextra -Wpedantic -Werror -Wconversion -Wsign-conversion)
endif()

include(CTest)
if(BUILD_TESTING)
  add_executable(test_island_kennitala tests/test_island_kennitala.c)
  target_link_libraries(test_island_kennitala PRIVATE island_kennitala)
  if(NOT MSVC)
    target_compile_options(test_island_kennitala PRIVATE -Wall -Wextra -Wpedantic -Werror -Wconversion -Wsign-conversion)
  endif()
  add_test(NAME test_island_kennitala COMMAND test_island_kennitala)
endif()
