---
title: Layers & Components
description: How to add or extend an entity layer, component, or property table in Steel.
sidebar:
  order: 3
---

Most new entities plug into an existing layer (`EntityLayer`, `MobLayer`, `AnimalLayer`, `MonsterLayer`, `ThrowableLayer`, ...). When you port a vanilla abstract superclass that multiple entities share (for example, `AbstractCow`, `AbstractHorse`, or `AbstractIllager`), you add a layer. If that class also owns shared state, you add a component and view.

## 1. Add the Layer Marker (`layer.rs`)

Add the new layer under its direct vanilla parent in `steel-core/src/entity/layer.rs`:

```rust
layers! {
    EntityLayer "Entity" {
        LivingLayer "LivingEntity" {
            MobLayer "Mob" {
                PathfinderLayer "PathfinderMob" {
                    AgeableLayer "AgeableMob" {
                        AnimalLayer "Animal" {
                            AbstractCowLayer "AbstractCow" {}
                        }
                    }
                }
            }
        }
        // ...
    }
}
```

The `layers!` macro generates:
- The marker struct (`AbstractCowLayer`)
- `impl Extends<AnimalLayer> for AbstractCowLayer` (direct parent only)
- `impl IsA<Ancestor> for AbstractCowLayer` for itself and every ancestor up to `EntityLayer`

Because `layer::*` is re-exported in `crate::entity::prelude`, entity types can immediately name `type Layer = AbstractCowLayer;`.

---

## 2. Provide Presets for Every Ancestor Table

A layer must provide a preset function for **every** property table that exists above it, even tables where the vanilla class overrides nothing. Those pass-through presets step the type parameter down by one layer via `.inherited()`.

For example, `AbstractCow` (`steel-core/src/entity/entities/mobs/passive/cow/abstract_cow.rs`) sits below `AnimalLayer`, so it exposes all five presets:

```rust
pub const fn entity_props<E: Parts>() -> EntityProps<E, AbstractCowLayer> {
    EntityProps {
        play_step_sound: play_step_sound::<E>,
        ..animal::entity_props().inherited()
    }
}

pub const fn living_props<E: Parts>() -> LivingProps<E, AbstractCowLayer> {
    LivingProps {
        sound_volume: sound_volume::<E>,
        hurt_sound: hurt_sound::<E>,
        death_sound: death_sound::<E>,
        ..animal::living_props().inherited()
    }
}

pub const fn mob_props<E: Parts>() -> MobProps<E, AbstractCowLayer> {
    MobProps {
        ambient_sound: ambient_sound::<E>,
        mob_interact: mob_interact::<E>,
        ..animal::mob_props().inherited()
    }
}

/// `AbstractCow` overrides no ageable property.
pub const fn ageable_props<E: Parts>() -> AgeableProps<E, AbstractCowLayer> {
    animal::ageable_props().inherited()
}

/// `AbstractCow` overrides no animal property.
pub const fn animal_props<E: Parts>() -> AnimalProps<E, AbstractCowLayer> {
    AnimalProps::new().inherited()
}
```

Notice the pattern:
- Every override is a `pub fn` in the layer module named after the property (`play_step_sound`, `mob_interact`, ...), so child types can call it as `super`.
- Only presets call `.inherited()`; concrete entity types never do.

---

## 3. Adding a Component, View, and New Property Table

If the vanilla superclass has **no state and no new overridable methods** (like `Monster` or `AbstractCow`), presets plus an optional `construct(mob_base: &MobBase)` function are all you need.

If it **owns state** or **declares new overridable methods**:

1. **Create the component struct** (e.g., `Age`, `Breeding`, `DisplayBase`):
   - Protect mutable state with `SyncMutex<...>`.
   - Implement `unsafe impl DowncastType` with a unique `steel:entity_component/<name>` key (see [DowncastType Keys](../../downcast)).
   - Implement `Component::save` and `Component::load` (write empty bodies if nothing is persisted; reset missing fields to defaults in `load`).

2. **Declare the property table with `layer_props!`** (if the vanilla class declares new overridable methods):
   ```rust
   layer_props! {
       pub struct AgeableProps<E>: AgeableMethods for Ageable
       where E: Parts,
       layer AgeableLayer,
       table AgeableTable::AGEABLE,
       component Age {
           fn breed_offspring(world: &Arc<World>, partner: &Ageable<'_>) -> Option<SharedEntity>;
       }
   }
   ```
   `layer_props!` generates the property table, `.inherited()`, dispatch trait, and view forwarding methods (see `steel-core/src/entity/component/props.rs` for details).

3. **Define the table trait, `Parts` trait, and borrowed view**:
   ```rust
   pub trait AgeableTable: mob::Parts + EntityTable<Layer: IsA<AgeableLayer>> + Has<Age> {
       const AGEABLE: AgeableProps<Self>;
   }

   pub trait Parts: AgeableTable {
       fn ageable(&self) -> Ageable<'_>;
   }

   impl<E: AgeableTable> Parts for E {
       fn ageable(&self) -> Ageable<'_> {
           Ageable::new(self)
       }
   }
   ```
   - Make the view `#[derive(Clone, Copy)]`, implement `Deref` to its parent view (`Ageable` -> `Mob`), and expose `View::of(entity: &dyn Entity) -> Option<Self>` via an `as_<layer>_methods` helper on `Entity` (`try_as_dyn`).
   - Re-export `pub use super::<layer>::Parts as _;` in `crate::entity::prelude`.

---

## 4. Extending an Existing Layer

### Adding a new property to an existing table

1. Add the method signature to `entity_props!` (in `entity/props.rs`) or the relevant `layer_props!` invocation.
2. Add the default body as a `pub fn` with the exact same name in that declaring module, and `XProps::new()` will wire it up automatically.
3. Update any intermediate layer presets whose vanilla class overrides that method.

### Adding an override to an intermediate layer

:::caution
When an existing layer gains a new override (for example, `AgeableMob` starts overriding a `MobProps` method that it previously did not override):
1. Add the layer function and include it in that layer's preset.
2. **Search child layers and concrete entities below that layer** for direct `super` calls that previously jumped past it (e.g., calling `mob::foo(self)` instead of `ageable::foo(self)`), and repoint them to the new layer function.
:::
