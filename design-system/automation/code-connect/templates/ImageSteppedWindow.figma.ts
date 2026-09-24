// url=https://www.figma.com/design/ioB3sP8LwBiTUPQN7jlF81/Figma_Automation_tests?node-id=163-1998
// source=design-system/automation/runtime/components.ts
// component=ImageSteppedWindow
import figma from 'figma'
const instance = figma.selectedInstance
const p0 = instance.getEnum("Outline", {"None": "None", "Green": "Green", "Orange": "Orange"})
export default {
  example: figma.code`ImageSteppedWindow({
    "Outline": ${JSON.stringify(p0)}
  }, {
    
  })`,
  id: "sac-imagesteppedwindow",
  imports: ["import { ImageSteppedWindow } from \"./design-system/automation/runtime/components\";"],
  metadata: { nestable: true }
}
