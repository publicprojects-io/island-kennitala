// swift-tools-version:5.9
import PackageDescription

let package = Package(
    name: "island-kennitala-with-swift",
    platforms: [.macOS(.v10_15), .iOS(.v13), .tvOS(.v13), .watchOS(.v6)],
    products: [
        .library(name: "PublicProjectsIslandKennitala", targets: ["PublicProjectsIslandKennitala"]),
    ],
    targets: [
        .target(name: "PublicProjectsIslandKennitala", path: "implementations/swift/Sources/PublicProjectsIslandKennitala"),
        .testTarget(name: "PublicProjectsIslandKennitalaTests", dependencies: ["PublicProjectsIslandKennitala"], path: "implementations/swift/Tests/PublicProjectsIslandKennitalaTests"),
    ]
)
