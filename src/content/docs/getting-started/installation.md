---
title: Installation
description: How to install Steel on your system.
sidebar:
  order: 1
---

This guide will show you how to install and run Steel.\
There are multiple ways to accomplish this:

- [Pre-built binaries](#pre-built-binaries)
- [Docker](#docker)
- [Egg (Pelican / Pterodactyl)](#egg)
- [Self-compiled](#self-compilation)

## What to select

You should choose the installation method that works best for where Steel will run.

- If you want to run Steel directly on the host system, use our pre-built binaries.

- If you already use Kubernetes, Docker Swarm, or a standard Docker host, the Docker container is the recommended option.

- If your target platform is Pelican, Pterodactyl, or another egg-based panel, use the provided Steel egg in JSON format.

- If you want native processor speeds, or if your platform or architecture is not currently supported, build Steel from source for your target system.

:::note[NOTE]
Your router must have port forwarding configured on the right ports for people to be able to access your server when they are not connected to your LAN, or you must use a service such as Tailscale if your ISP does not support port forwarding.
:::

| Method                          | Linux x64 | Linux arm64 | Linux armv7 | Linux armv6 | Windows x64 | Windows arm | Mac arm | Mac x64 | Android arm64  |  Android x64 |
| ------------------------------- | :-------: | :---------: | :---------: | :---------: | :---------: | :---------: | :-----: | :-----: | :------------: | :----------: |
| [Binary](#pre-built-binaries)   |    ✅     |     ❌      |     ❌      |     ❌      |     ✅      |     ❌      |   ✅    |   ❌    |       ✅       |      ✅      |
| [Docker](#docker)               |    ✅     |     ✅      |     ❌      |     ❌      |     ✅      |     ✅      |   ✅    |   ✅    |       ❌️       |      ❌️      |
| [Egg](#egg)                     |    ✅     |     ❌      |     ❌      |     ❌      |     ❌      |     ❌      |   ❌    |   ❌    |       ❌️       |      ❌️      |
| [Self-built](#self-compilation) |    ✅     |     ✅      |     ⚠️      |     ⚠️      |     ✅      |     ✅      |   ✅    |   ✅    |       ⚠️       |      ⚠️      |

✅: Supported. ❌: Not currently supported. ⚠️: Needs small adjustments.

The sections below describe each option in more detail.

## Pre-built Binaries

Pre-built binaries are available on our [downloads page](../../download) for the following platforms:

- Linux (x86_64)
- Windows (x86_64)
- MacOS (arm64)
- Android (arm64, x86_64)

Alternatively, our [GitHub releases](https://github.com/Steel-Foundation/SteelMC/releases) page has the exact same binaries available for download.

Once downloaded, the server can be run by opening your preferred terminal (e.g. Powershell, Kitty, Termux, etc.) in the directory that holds the downloaded binary and running the following command:

```bash
# Windows
./steel.exe

# MacOS / Linux / Android(termux)
chmod +x ./steel
./steel
```

:::caution[WARNING]
For MacOS users, it is necessary to enable Development Mode on the system to be able to execute Steel, since it is not officially signed.
:::

This can be achieved through running the following command in your terminal and entering your administrator password:

```bash
sudo devtools enable
```


## Docker

Steel does not publish an image with the `latest` tag. Use a specific version tag instead, this way upgrades are always planned and no container updates unexpectedly.

The `nightly` tag is available for testing extensions and upcoming changes early. It follows the latest commit on the `master` branch and may contain bugs that have not been fixed for a release yet. Do not use `nightly` in production if you wish to avoid bugs and half-implemented features.

### Start the image

Run the Steel container with the server port exposed and local folders mounted for configuration and saves:

```bash
docker run -d -it -p 25565:25565 -v ./config:/config -v ./saves:/saves -v ./logs:/logs --name steel-mc ghcr.io/steel-foundation/steelmc:<version>
```

:::tip[TIP]
 To access the console of steel in the docker container the command is:
```bash
docker attach <steel-mc|container name>
```
:::

:::note[NOTE]
The docker pull for nightly is: `docker pull ghcr.io/steel-foundation/steelmc:nightly`
:::

:::tip[TIP]
The same setup can be written as a Docker Compose service (Recommended):
```yaml
# docker-compose.yml
services:
  steel:
    image: ghcr.io/steel-foundation/steelmc:<version>
    stdin_open: true
    tty: true
    container_name: steel-mc
    ports:
      - 25565:25565
   volumes:
     - ./config:/config
     - ./saves:/saves
     - ./logs:/logs
```
Docker Compose is another way to write the `docker run` command in a file.\
You can find the full Docker Compose reference [here.](https://docs.docker.com/reference/compose-file/)
:::

### How to change ports and folders

For those who don't know how to configure docker, here's a small cheat sheet of the configurable parameters:

- **`-p` (`--port`, `ports`):** The first number represents the host port, which can be changed. The second one is the port inside the Docker container and should only be changed to match the one in the Steel config. For example, `-p 1111:25565` makes the Minecraft server reachable on port `1111` on the Linux server.
- **`-v` (`--volume`, `volumes`):** The route before the colon is the path on your host system, which can be relative to the compose file. The path after the colon is inside the Docker container and should not be changed.

## Egg

For Pterodactyl, Steel provides an egg that can be imported directly from the panel's egg store in the future.

For other egg-based platforms, use the JSON egg file from the link, or download the matching egg from one of the supported stores when available.
Download JSON egg [here.](https://steelmc.dev/data/egg-steel.json)

### Environement variables

| Name | default | Description |
| ---- | --- | --- |
| VERSION | latest | The specific steel version which should be used. It is recommended to choose a specific version, because latest will automatically update even if you do not intend it to. |
| GITHUB_USER | <empty> | Allows for downloading the egg through GitHub to bypass the rate limit, if you would like to do this enter your GitHub username here. |
| GITHUB_OAUTH_TOKEN | <empty> | The authorization token for the GitHub username to log in.|


## Self Compilation

### Requirements

- **Rust nightly toolchain** - Steel uses Rust 2024 edition features
- **64-bit operating system** - Linux, MacOS, or Windows
- **Git** - To clone the repository

### Installing Rust

If you don't have Rust installed, use [rustup](https://rustup.rs/).

```bash
# For Unix systems only (e.g. MacOS, Linux)
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
```

Steel requires the nightly toolchain. The repository includes a `rust-toolchain.toml` that automatically selects the correct version.

### Building from Source

```bash
# Clone the repository
git clone https://github.com/Steel-Foundation/SteelMC.git
cd SteelMC

# Build in release mode (recommended for running)
cargo build-native --release
```

:::note[NOTE]
**The binary will be at `./target/release/steel`**
:::

:::caution[CAUTION]
If you want to build for armv6 and armv7, you also need to clone simdnbt change in the Cargo.toml to use your local version and remove the restriction of 64bit from simdnbt.

When building for Android it is recommended to use another device to build using [cross](https://github.com/cross-rs/cross), you also must specify the tls-native flag for the binary to work. The build command for an android-arm64 target would look something like this:
```bash
cross build --release --target aarch64-linux-android --features tls-native`
```
Other supported [targets](https://github.com/cross-rs/cross#supported-targets).

For more help we can support you on our [discord.](/discord)
:::


#### Build Commands

| Command                        | Purpose                                                                                 |
| ------------------------------ | --------------------------------------------------------------------------------------- |
| `cargo build-native`           | Debug build (faster compile, slower runtime, with architecture-specific optimizations) |
| `cargo build-native --release` | Release build (slower compile, optimized, with architecture-specific optimizations)    |
| `cargo build`                  | Debug build (faster compile, slower runtime)                                            |
| `cargo build --release`        | Release build (slower compile, optimized)                                               |
| `cargo check`                  | Fast syntax and type checking                                                           |
| `cargo test`                   | Run the test suite                                                                      |
| `cargo clippy`                 | Run the linter                                                                          |

:::caution[CAUTION]
Native builds can't be executed on other machines, only in the same one where they were compiled or one that shares the same cpu chipset.
:::

#### Build Features

Steel supports optional build features that can be enabled with `--features`:

```bash
# Enable deadlock detection (debug only)
cargo build-native --features deadlock_detection

# Enable heap profiling with dhat
cargo build-native --features dhat-heap

# Disable the default mimalloc allocator
cargo build-native --no-default-features
```

**Available features:**

| Feature              | Description                                                               |
| -------------------- | ------------------------------------------------------------------------- |
| `mimalloc`           | Use mimalloc allocator (enabled by default)                               |
| `deadlock_detection` | Enable parking_lot deadlock detection for debugging lock issues           |
| `dhat-heap`          | Enable heap profiling with dhat                                           |
| `tls-native`         | Forces reqwest to use tls-native instead of rustls(Obligatory on Android) |

**Deadlock Detection** is particularly useful during development if you're experiencing hangs or suspect lock-related issues. When enabled, parking_lot will detect potential deadlocks and panic with diagnostic information.

### Running the Server
After building the binary from source you can run it using:
```bash
./target/release/steel
```
Or you can run steel using cargo directly:
```bash
# Run with release optimizations
cargo run --release

# Run with native and release optimizations
cargo run-native --release
```

## Next Steps

Now that you have Steel running, proceed to [Configuration](/for-administrators/configuration/overview/) to customize your server.
