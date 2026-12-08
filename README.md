# Third Person Gameplay Playtest

A focused third-person movement sandbox built with React, Vite and Three.js. This repository is trimmed to the playable test scene and the systems needed to exercise the character controller.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (default port 3000).

## Controls

| Action | Keyboard / mouse | Gamepad | Touch |
|---|---|---|---|
| Move | WASD / arrows | Left stick / D-pad | Left virtual stick |
| Run | Shift | Triggers / bumpers | Push joystick to outer ring or use sprint lock |
| Jump | Space | A / Cross | Jump button |
| Kick | F | X / mapped action | Kick button |
| Fall / get up | K / G | B / mapped action | Fall / get up button |
| Camera | Mouse drag / captured mouse | Right stick | Drag on right side |

The game automatically detects keyboard, touch and connected gamepad input. Use the top-right controls to mute audio, cycle the camera preset, capture the mouse or reset the player.

## Included gameplay systems

- Third-person character movement, run, jump and air state
- Capsule-vs-OBB collision and a compact obstacle test area
- Mixamo character and procedural fallback mannequin
- Spring-arm camera, camera collision, dynamic FOV and landing / impact shake
- Keyboard, Gamepad API and mobile dual-stick controls
- Footsteps, jump and impact sound effects
- Small runtime HUD for movement state, speed, FPS and active input

## Project structure

```
src/
  components/
    MobileTouchControls.tsx
    ThirdPersonViewport.tsx
  types/controller.ts
  utils/
    audioManager.ts
    physics.ts
public/assets/
  models/
  textures/
```

`PRD.md` retains the source gameplay specification. There is no Chromium/CPC source tree, editor drawer, scene graph or code exporter in this playtest build.
