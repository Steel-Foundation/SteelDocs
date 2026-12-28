---
title: Entities Overview
description: Overview of Steel's entity system with a concrete example of how entities are structured and used.
sidebar:
  order: 0
---

Vanilla Minecraft models entities as a deep class hierarchy, such as `Entity -> LivingEntity -> Mob -> PathfinderMob -> AgeableMob -> Animal -> Chicken`. Rather than trying to recreate class inheritance with deep Rust trait hierarchies, Steel builds each entity out of a struct of components and a few `const` property tables.

## What a Steel Entity Looks Like

Here is a trimmed version of `SnowballEntity` (`steel-core/src/entity/entities/objects/projectiles/snowball.rs`), which corresponds to vanilla's `Snowball extends ThrowableItemProjectile extends ThrowableProjectile extends Projectile extends Entity`:

```rust
#[entity_behavior(class = "Snowball")]
#[derive(Entity)]
pub struct SnowballEntity {
    base: EntityBase,
    entity_type: EntityTypeRef,
    #[entity(component)]
    projectile: ProjectileBase,
    #[entity(component)]
    thrown_item: ThrownItem,
    entity_data: SyncMutex<SnowballEntityData>,
}

impl EntityTable for SnowballEntity {
    type Layer = ThrowableLayer;
    const ENTITY: EntityProps<Self> = throwable::entity_props();
}

impl ProjectileTable for SnowballEntity {
    const PROJECTILE: ProjectileProps<Self> = ProjectileProps {
        on_hit: Self::projectile_on_hit,
        on_hit_entity: Self::projectile_on_hit_entity,
        ..throwable::projectile_props()
    };
}

impl SnowballEntity {
    fn projectile_on_hit(&self, hit: &ProjectileHit) {
        projectile::on_hit(self, hit);
        self.broadcast_entity_event(EntityStatus::Death);
        self.set_removed(RemovalReason::Discarded);
    }
}
```

A few things to notice right away:

- **Shared state lives in components.** `ProjectileBase` and `ThrownItem` hold the projectile and item state and save/load their own NBT. Marking them with `#[entity(component)]` lets `#[derive(Entity)]` wire up saving, loading, and lookup automatically.
- **Overridable methods live in `const` tables.** `SnowballEntity` declares its vanilla parent once (`type Layer = ThrowableLayer`) and builds each table on that layer's preset (`throwable::entity_props()`, `throwable::projectile_props()`). If you accidentally use the wrong layer's preset, the code will not compile.
- **`super` calls are plain function calls.** Inside `projectile_on_hit`, calling `projectile::on_hit(self, hit)` runs the parent layer's implementation directly, wherever vanilla places `super.onHit(hit)`.
- **Registration is automatic.** `#[entity_behavior(class = "Snowball")]` tells the build script to register the entity's spawn and NBT load factories for `minecraft:snowball`.

## How Callers Interact With Entities

Gameplay code usually works with `&dyn Entity` (or a concrete entity struct) using `use crate::entity::prelude::*;`. Instead of downcasting to a concrete type, callers ask for a lightweight view of the layer or capability they care about:

```rust
use crate::entity::prelude::*;

// Layer views from `&dyn Entity`
if let Some(living) = entity.as_living_entity() {
    living.heal(2.0);
}

if let Some(mob) = entity.as_mob() {
    mob.play_ambient_sound();
}

// On a concrete entity, `Parts` traits give direct access to its views
if !chicken.animal().is_baby() {
    chicken.play_sound(&sound_events::ENTITY_CHICKEN_EGG, 1.0, 1.0);
}

// Vanilla interfaces are capability traits
if let Some(shearable) = entity.as_shearable()
    && shearable.ready_for_shearing()
{
    // ...
}
```

## Where to Go Next

- [**Entity Architecture & Design Choices**](../architecture): Why the system is designed this way, what mistakes it prevents at compile time, and the alternatives we tried.
- [**Creating Entities**](../creating-entities): How to implement and register a new entity, with minimal and full mob examples.
- [**Layers & Components**](../layers-and-components): How to add or extend a shared vanilla layer, component, or property table.
- [**Class Flattener**](../../tools/class_flattener): Flatten a vanilla Java class before porting it so every effective override and `super` call is visible in one place.
- [**DowncastType Keys**](../../downcast): How Steel's deterministic downcasting works across entities, components, block entities, and menus.
