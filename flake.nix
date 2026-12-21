{
  description = "ORM benchmarks";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
    flake-utils.url = "github:numtide/flake-utils";
  };

  outputs =
    { nixpkgs, flake-utils, ... }:
    flake-utils.lib.eachDefaultSystem (
      system:
      let
        pkgs = import nixpkgs { inherit system; };
      in
      {
        devShells.default = pkgs.mkShell {
          packages = [
            pkgs.k6
            pkgs.duckdb
            pkgs.bun
            pkgs.pnpm
            pkgs.nodejs_24
            pkgs.prisma-engines_7
          ];
        };
      }
    );
}
