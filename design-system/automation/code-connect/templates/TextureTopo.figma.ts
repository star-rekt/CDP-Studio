// url=https://www.figma.com/design/ioB3sP8LwBiTUPQN7jlF81/Figma_Automation_tests?node-id=163-2003
// source=design-system/automation/runtime/components.ts
// component=TextureTopo
import figma from 'figma'
const instance = figma.selectedInstance
const p0 = instance.getEnum("Strength", {"Subtle": "Subtle", "Full": "Full"})
export default {
  example: figma.code`TextureTopo({
    "Strength": ${JSON.stringify(p0)}
  }, {
    
  })`,
  id: "sac-texturetopo",
  imports: ["import { TextureTopo } from \"./design-system/automation/runtime/components\";"],
  metadata: { nestable: true }
}
