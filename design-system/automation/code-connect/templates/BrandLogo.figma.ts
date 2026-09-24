// url=https://www.figma.com/design/ioB3sP8LwBiTUPQN7jlF81/Figma_Automation_tests?node-id=172-2905
// source=design-system/automation/runtime/components.ts
// component=BrandLogo
import figma from 'figma'
const instance = figma.selectedInstance
const p0 = instance.getEnum("Tone", {"Ink": "Ink", "Cream": "Cream"})
const p1 = instance.getEnum("Size", {"Small": "Small", "Large": "Large"})
export default {
  example: figma.code`BrandLogo({
    "Tone": ${JSON.stringify(p0)},
    "Size": ${JSON.stringify(p1)}
  }, {
    
  })`,
  id: "sac-brandlogo",
  imports: ["import { BrandLogo } from \"./design-system/automation/runtime/components\";"],
  metadata: { nestable: true }
}
