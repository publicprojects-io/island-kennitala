cmake_minimum_required(VERSION 3.16)

project(island_kennitala
  VERSION 0.1.1
  DESCRIPTION "Validate the Personal Identity Code (Kennitala) of Iceland"
  HOMEPAGE_URL "https://github.com/publicprojects-io/island-kennitala/tree/main/implementations/cpp"
  LANGUAGES CXX)

include(GNUInstallDirs)

# The header-only library: link publicprojects::island_kennitala to get the include path and C++17.
add_library(island_kennitala INTERFACE)
add_library(publicprojects::island_kennitala ALIAS island_kennitala)
target_include_directories(island_kennitala INTERFACE
  $<BUILD_INTERFACE:${CMAKE_CURRENT_SOURCE_DIR}/include>
  $<INSTALL_INTERFACE:${CMAKE_INSTALL_INCLUDEDIR}>)
target_compile_features(island_kennitala INTERFACE cxx_std_17)

# cmake --install puts the header and a package configuration in place, so that
# find_package(island_kennitala CONFIG REQUIRED) provides publicprojects::island_kennitala.
install(TARGETS island_kennitala EXPORT island_kennitala-targets)
install(DIRECTORY include/ DESTINATION ${CMAKE_INSTALL_INCLUDEDIR})
install(EXPORT island_kennitala-targets
  FILE island_kennitalaConfig.cmake
  NAMESPACE publicprojects::
  DESTINATION ${CMAKE_INSTALL_LIBDIR}/cmake/island_kennitala)

# The tests build only when this is the top-level project, not when it is fetched by another.
if(CMAKE_SOURCE_DIR STREQUAL CMAKE_CURRENT_SOURCE_DIR)
  option(BUILD_TESTING "Build the tests" ON)
  if(BUILD_TESTING)
    enable_testing()
    add_executable(test_island_kennitala tests/test_island_kennitala.cpp tests/second_unit.cpp)
    target_link_libraries(test_island_kennitala PRIVATE publicprojects::island_kennitala)
    set_target_properties(test_island_kennitala PROPERTIES CXX_EXTENSIONS OFF)
    if(MSVC)
      target_compile_options(test_island_kennitala PRIVATE /W4 /WX /utf-8)
    else()
      target_compile_options(test_island_kennitala PRIVATE -Wall -Wextra -Wpedantic -Werror -Wconversion -Wsign-conversion -Wshadow)
    endif()
    add_test(NAME test_island_kennitala COMMAND test_island_kennitala)
  endif()
endif()
