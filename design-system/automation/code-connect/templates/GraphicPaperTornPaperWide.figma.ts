// url=https://www.figma.com/design/ioB3sP8LwBiTUPQN7jlF81/Figma_Automation_tests?node-id=163-1838
// source=design-system/automation/runtime/components.ts
// component=GraphicPaperTornPaperWide
import figma from 'figma'
const instance = figma.selectedInstance
const p0 = instance.getEnum("Color", {"Ink": "Ink", "Cream": "Cream", "Orange": "Orange", "Green": "Green"})
export default {
  example: figma.code`GraphicPaperTornPaperWide({
    "Color": ${JSON.stringify(p0)}
  }, {
    
  })`,
  id: "sac-graphicpapertornpaperwide",
  imports: ["import { GraphicPaperTornPaperWide } from \"./design-system/automation/runtime/components\";"],
  metadata: { nestable: true }
}
