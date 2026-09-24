// url=https://www.figma.com/design/ioB3sP8LwBiTUPQN7jlF81/Figma_Automation_tests?node-id=163-1730
// source=design-system/automation/runtime/components.ts
// component=GraphicCircleCircle2
import figma from 'figma'
const instance = figma.selectedInstance
const p0 = instance.getEnum("Color", {"Ink": "Ink", "Cream": "Cream", "Orange": "Orange", "Green": "Green"})
export default {
  example: figma.code`GraphicCircleCircle2({
    "Color": ${JSON.stringify(p0)}
  }, {
    
  })`,
  id: "sac-graphiccirclecircle2",
  imports: ["import { GraphicCircleCircle2 } from \"./design-system/automation/runtime/components\";"],
  metadata: { nestable: true }
}
