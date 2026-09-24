// url=https://www.figma.com/design/ioB3sP8LwBiTUPQN7jlF81/Figma_Automation_tests?node-id=163-1825
// source=design-system/automation/runtime/components.ts
// component=GraphicBrushBrushStrip
import figma from 'figma'
const instance = figma.selectedInstance
const p0 = instance.getEnum("Color", {"Ink": "Ink", "Cream": "Cream", "Orange": "Orange", "Green": "Green"})
export default {
  example: figma.code`GraphicBrushBrushStrip({
    "Color": ${JSON.stringify(p0)}
  }, {
    
  })`,
  id: "sac-graphicbrushbrushstrip",
  imports: ["import { GraphicBrushBrushStrip } from \"./design-system/automation/runtime/components\";"],
  metadata: { nestable: true }
}
