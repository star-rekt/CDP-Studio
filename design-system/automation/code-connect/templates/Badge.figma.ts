// url=https://www.figma.com/design/ioB3sP8LwBiTUPQN7jlF81/Figma_Automation_tests?node-id=172-3177
// source=design-system/automation/runtime/components.ts
// component=Badge
import figma from 'figma'
const instance = figma.selectedInstance
const p0 = instance.getString("Label")
const p1 = instance.getString("Redemption")
const p2 = instance.getEnum("Context", {"PLP": "PLP", "PDP": "PDP", "CPLP": "CPLP"})
const p3 = instance.getEnum("Tone", {"Ink": "Ink", "Orange": "Orange"})
export default {
  example: figma.code`Badge({
    "Label": ${JSON.stringify(p0)},
    "Redemption": ${JSON.stringify(p1)},
    "Context": ${JSON.stringify(p2)},
    "Tone": ${JSON.stringify(p3)}
  }, {
    
  })`,
  id: "sac-badge",
  imports: ["import { Badge } from \"./design-system/automation/runtime/components\";"],
  metadata: { nestable: true }
}
