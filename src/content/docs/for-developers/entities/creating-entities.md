---
title: Creating Entities
description: Practical guide and examples for implementing and registering entities in Steel.
sidebar:
  order: 2
---

Concrete entities live under `steel-core/src/entity/entities/`. For the design rationale behind the system, see [Entity Architecture & Design Choices](../architecture).

## 1. Inspect the Vanilla Class First

Before writing Rust, run [`tools/class-flattener`](../../tools/class_flattener) on the vanilla class:

```bash
# Overview of the class chain, constructors, and overrides
cargo run -q --release --manifest-path tools/class-flattener/Cargo.toml -- Endermite -s

# Inspect specific methods and constructors
cargo run -q --release --manifest-path tools/class-flattener/Cargo.toml -- Endermite -m tick -m aiStep -m '<init>'
```

Look for five things:
1. **Superclass**: Which `Layer` marker and components to use (for example `Monster` -> `MonsterLayer`).
2. **Overridden methods**: Which table entries to override and where `super` sits (`first`, `last`, `middle`, `conditional`, or `no super call`).
3. **Interfaces**: Which capability traits to implement (`Enemy`, `Shearable`, `ItemSteerable`, ...).
4. **Constructor chain (`-m '<init>'`)**: What runs in `from_base` and `MobBase::new(Self::construct)`.
5. **Save/load**: What `addAdditionalSaveData` and `readAdditionalSaveData` persist beyond parent layers.

---

## 2. Examples

### Minimal Entity (`EntityLayer`)

A basic entity only needs `EntityBase`, `EntityTypeRef`, `#[entity_behavior]`, `#[derive(Entity)]`, `EntityTable`, and `FromEntityBase` (from `steel-core/src/entity/entities/objects/technical/marker.rs`):

```rust
#[entity_behavior(class = "Marker")]
#[derive(Entity)]
pub struct MarkerEntity {
    base: EntityBase,
    entity_type: EntityTypeRef,
}

impl EntityTable for MarkerEntity {
    type Layer = EntityLayer;
    const ENTITY: EntityProps<Self> = EntityProps {
        // `Marker.tick` does nothing.
        tick: |_| {},
        can_add_passenger: |_, _| false,
        could_accept_passenger: |_| false,
        piston_push_reaction: |_| PushReaction::IgnoreEntity,
        is_ignoring_block_triggers: |_| true,
        ..EntityProps::new()
    };
}

impl FromEntityBase for MarkerEntity {
    fn from_base(base: EntityBase, entity_type: EntityTypeRef) -> Self {
        base.set_no_physics(true);
        Self { base, entity_type }
    }
}
```

### Full Mob (`MonsterLayer`)

A mob adds layer components, synced data, custom state behind a `SyncMutex`, layer tables, a `construct` callback, capabilities, and a spawn rule (trimmed from `steel-core/src/entity/entities/mobs/hostile/endermite.rs`):

```rust
#[entity_behavior(class = "Endermite", spawn_rule)]
#[derive(Entity)]
#[entity(save = Self::save_life, load = Self::load_life)]
pub struct EndermiteEntity {
    base: EntityBase,
    entity_type: EntityTypeRef,
    #[entity(component)]
    living_base: LivingEntityBase,
    #[entity(component)]
    mob_base: MobBase,
    life: SyncMutex<i32>,
    entity_data: SyncMutex<EndermiteEntityData>,
}

impl FromEntityBase for EndermiteEntity {
    fn from_base(base: EntityBase, entity_type: EntityTypeRef) -> Self {
        let mut entity_data = EndermiteEntityData::new();
        let living_base = LivingEntityBase::new(entity_type, &mut entity_data);
        Self {
            base,
            entity_type,
            living_base,
            mob_base: MobBase::new(Self::construct),
            life: SyncMutex::new(0),
            entity_data: SyncMutex::new(entity_data),
        }
    }
}

impl Enemy for EndermiteEntity {}

impl EntityTable for EndermiteEntity {
    type Layer = MonsterLayer;
    const ENTITY: EntityProps<Self> = EntityProps {
        movement_emission: |_| EntityMovementEmission::Events,
        tick: Self::entity_tick,
        ..monster::entity_props()
    };
}

impl LivingTable for EndermiteEntity {
    const LIVING: LivingProps<Self> = LivingProps {
        hurt_sound: |_, _| Some(&sound_events::ENTITY_ENDERMITE_HURT),
        death_sound: |_| Some(&sound_events::ENTITY_ENDERMITE_DEATH),
        ai_step: Self::living_ai_step,
        ..monster::living_props()
    };
}

impl MobTable for EndermiteEntity {
    const MOB: MobProps<Self> = MobProps {
        ambient_sound: |_| Some(&sound_events::ENTITY_ENDERMITE_AMBIENT),
        ..monster::mob_props()
    };
}

impl EndermiteEntity {
    pub(crate) const SPAWN_RULE: SpawnRule = |entity_type, level, spawn_reason, pos, _| {
        monster::check_any_light_monster_spawn_rules(entity_type, level, spawn_reason, pos)
            && spawn_reason.is_spawner()
    };

    fn construct(mob_base: &MobBase) {
        monster::construct(mob_base);
        mob_base.set_xp_reward(3);
        let goals = mob_base.goal_selector();
        goals.add_goal(1, FloatGoal::new(mob_base));
        goals.add_goal(2, MeleeAttackGoal::new(1.0, false));
    }

    fn entity_tick(&self) {
        self.living().set_y_body_rot(self.rotation().0);
        mob::tick(self);
    }

    fn living_ai_step(&self) -> Option<MoveResult> {
        let movement = monster::ai_step(self);
        self.age();
        movement
    }

    fn save_life(&self, nbt: &mut NbtCompound) {
        nbt.insert("Lifetime", *self.life.lock());
    }

    fn load_life(&self, nbt: BorrowedNbtCompoundView<'_, '_>) {
        *self.life.lock() = nbt.int_value("Lifetime").unwrap_or(0);
    }
}
```

---

## 3. What Each Piece Does

### `#[derive(Entity)]`

| Field / Attribute | What it does |
| --- | --- |
| `base: EntityBase` | Required. Shared base entity state. |
| `entity_type: EntityTypeRef` | Or omit the field and use `#[entity(entity_type = &vanilla_entities::PLAYER)]` for single-type entities. |
| `entity_data: SyncMutex<...EntityData>` | Optional. Automatically wired into `Entity::synced_data`. |
| `#[entity(component)]` | Wires up component lookup and calls `Component::save` / `load` in declaration order. |
| `#[entity(save = ..., load = ...)]` | Type-specific NBT saved/loaded after all components. Must be paired. |
| `#[entity(no_save_data)]` | Emits empty `save_additional` / `load_additional` for vanilla entities that intentionally save nothing extra (like `FishingHook`). |

### Registration (`#[entity_behavior]`)

`steel-core/build/entities.rs` scans `steel-core/src/entity/entities/**/*.rs` for `#[entity_behavior]` and matches the vanilla class name in `classes.json`:

- `class = "Chicken"`: Vanilla class name in `classes.json` (defaults to the Rust struct name).
- `spawn_rule`: Registers `Self::SPAWN_RULE` for vanilla `SpawnPlacements`.
- `parts = N`: Reserves `N` contiguous sub-entity IDs for multipart entities.
- `#[json_arg(...)]`: Passes extra per-entry data from `classes.json` into `new` / `from_saved`.

Remember to re-export your struct in `steel-core/src/entity/entities/mod.rs`, since the generated registration imports `crate::entity::entities::*`.

For passive biome mobs, also define `WORLDGEN_SPAWN_RULE` and `WORLDGEN_SPAWN_GROUP` (see `ChickenEntity` or `SheepEntity`).

### Layers and Presets

Pick the deepest layer in `steel-core/src/entity/layer.rs` that matches the vanilla superclass:

```text
EntityLayer
├── LivingLayer
│   └── MobLayer
│       └── PathfinderLayer
│           ├── AgeableLayer
│           │   └── AnimalLayer
│           │       └── AbstractCowLayer
│           └── MonsterLayer
├── ProjectileLayer
│   ├── ThrowableLayer
│   │   └── ThrownPotionLayer
│   ├── AbstractArrowLayer
│   └── HurtingProjectileLayer
│       ├── FireballLayer
│       └── AbstractWindChargeLayer
├── BlockAttachedLayer
├── VehicleEntityLayer
│   └── AbstractMinecartLayer
└── DisplayLayer
```

Each table uses **your layer's** preset as its `..` tail (or `XProps::new()` if your layer is the one that declares that table). For example, an `AnimalLayer` entity uses `..animal::entity_props()`, `..animal::living_props()`, `..animal::mob_props()`, `..animal::ageable_props()`, and `..AnimalProps::new()`.

The compiler will reject a mismatched preset or a missing component.

### Construction

- **Default path (`FromEntityBase`)**: Gives you both `new` and `from_saved` automatically using `entity_type.dimensions`. Most entities use this.
- **Custom path (`WeakSelf::build`)**: If fresh spawns and loaded entities initialize differently (like `ChestMinecartEntity`'s `first_tick` flag, or custom bounding boxes), implement `new` and `from_saved` yourself using `WeakSelf::build(|this| ...)`.

For mobs, pass a `construct` callback to `MobBase::new(Self::construct)` and match vanilla's constructor order (check with `class-flattener ... -m '<init>'`). For example, in `ChickenEntity`, `Mob` registers goals before `Animal` sets its pathfinding malus, and then `Chicken` clears the water malus:

```rust
fn construct(mob_base: &MobBase) {
    Self::register_goals(mob_base);
    animal::construct(mob_base);
    mob_base.pathfinding_malus().lock().set(PathType::Water, 0.0);
}
```

### Shared Helpers

- **Variants (`crate::entity::variant::Variants`)**: Shared helper for mobs with biome variants and sound variants (`Chicken`, `Cow`, `Pig`), covering NBT save/load, spawn selection, and breeding.
- **Capabilities**: Implement vanilla interface traits (`Shearable`, `Enemy`, `ItemSteerable`, ...) directly on your struct so `entity.as_shearable()` etc. pick them up automatically.

---

## 4. Tips & Common Pitfalls

- **Keep tables clean**: Use inline closures for one-liners (`is_pickable: |_| true`), and inherent methods named after the table and entry for anything longer (`entity_tick`, `living_ai_step`, `mob_finalize_spawn`).
- **Drop locks early**: Copy out what you need from `self.state.lock()`, drop the guard, and then call `set_removed`, `play_sound`, `hurt`, etc.
- **Watch `uses_default_push`**: If you override `push_entity`, `push_entities`, or custom cramming rules, set `uses_default_push: |_| false` so the batched push fast path does not bypass your override.
- **Client-local effects**: Vanilla `Level.addParticle` and `playLocalSound` in shared tick code are client-only. Add a short `// VANILLA CLIENT-LOCAL: ...` comment when skipping them.
- **Math parity**: Use `steel_math::trig` for `Mth.sin`/`cos`/`atan2` (and `std` for `Math.*`), keep float precision (`f64::from(0.4_f32)`), and use `.floor()` instead of `as i32` where vanilla calls `Mth.floor`.
- **Tests**: Put focused tests next to the entity (or in a `tests/` submodule), using `fresh_loaded_test_world` and `load_additional` from `crate::test_support`.
