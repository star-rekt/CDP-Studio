// url=https://www.figma.com/design/ioB3sP8LwBiTUPQN7jlF81/Figma_Automation_tests?node-id=172-2979
// source=design-system/automation/runtime/components.ts
// component=ImageAsset
import figma from 'figma'
const instance = figma.selectedInstance
const p0 = instance.getEnum("Fit", {"Fill": "Fill", "Contain": "Contain"})
const p1 = instance.getEnum("Tone", {"Photo": "Photo", "Tinted": "Tinted"})
export default {
  example: figma.code`ImageAsset({
    "Fit": ${JSON.stringify(p0)},
    "Tone": ${JSON.stringify(p1)}
  }, {
    
  })`,
  id: "sac-imageasset",
  imports: ["import { ImageAsset } from \"./design-system/automation/runtime/components\";"],
  metadata: { nestable: true }
}
