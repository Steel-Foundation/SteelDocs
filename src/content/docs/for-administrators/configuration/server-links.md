---
title: How to add server links
description: Basic undertanding about server links and how to configure them.
---

At first, what are server links? Server links give you the ability to add onto the pause screen of the user links which he can later
click. For example the servers marketplace, website, etc.

There are two options, first ones are built-in, they are quick to setup but not many configuration
options are available. The other option is TextComponents, where you can create and style how you want.

## Enabling server links

Server links are enabled by default, but you can activate and deactivate them by tweaking this option in the `config/config.toml`:
```toml
# /config/config.toml

[server.server_links]
# Enable server links feature
enable = true
```

## Built-in server links

You have 10 built-in types for server links:

- `bug_report`
- `community_guidelines`
- `support`
- `status`
- `feedback`
- `community`
- `website`
- `forums`
- `news`
- `announcements`

The special case is `bug_report` which will be displayed when the server breaks, throws an exception or sends
malformed data to the client.

It can be used like this:
```toml
[[server.server_links.links]]
label = "bug_report"
url = "https://github.com/4lve/SteelMC/issues"
```

full example:
```toml
# /config/config.toml

[server.server_links]
# Enable server links feature
enable = true

# Built-in link type (simple string label)
[[server.server_links.links]]
label = "bug_report"
url = "https://github.com/4lve/SteelMC/issues"
```

## Custom server links
These utilize TextComponent, so you have a lot more functionality for the design: custom text, color, etc.
```toml
[[server.server_links.links]]
label = { text = "Visit the SteelMC Discord", color = "blue", bold = true }
url = "https://discord.gg/suSXXNdVSf"
```
On the web you can find many more tutorials about TextComponent and how to use it.

<details>
<summary>Full example config</summary>

```toml
# /config/config.toml

[server]
# Server port
server_port = 25565
# Maximum number of players allowed on the server
max_players = 20
# Maximum view distance in chunks
view_distance = 10
# Maximum simulation distance in chunks
simulation_distance = 10
# Maximum chained neighbor-update tasks
max_chained_neighbor_updates = 1000000
# Whether to use Mojang's authentication service
online_mode = true
# Whether to enable encryption for client-server communication
encryption = true
# Message of the day displayed in server lists
motd = "A Steel Server"
# Whether to use a custom favicon for the server
use_favicon = true
# Path to the favicon file (PNG format, 64x64 pixels)
favicon = "config/favicon.png"
# Whether to enforce secure chat
enforce_secure_chat = false

# Compression settings
[server.compression]
threshold = 256
level = 4

# Server links configuration
[server.server_links]
# Enable server links feature
enable = true

# Built-in link type (simple string label)
[[server.server_links.links]]
label = "bug_report"
url = "https://github.com/4lve/SteelMC/issues"

# Another built-in type
[[server.server_links.links]]
label = "website"
url = "https://github.com/4lve/SteelMC"

# The news channel on discord
[[server.server_links.links]]
label = "announcements"
url = "https://discord.com/channels/1428487339759370322/1428487584966774795"

# Custom TextComponent (object label with formatting)
[[server.server_links.links]]
label = { text = "Visit the SteelMC Discord", color = "blue", bold = true }
url = "https://discord.gg/suSXXNdVSf"
```
</details>
