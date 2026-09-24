// url=https://www.figma.com/design/ioB3sP8LwBiTUPQN7jlF81/Figma_Automation_tests?node-id=172-2474
// source=design-system/automation/runtime/components.ts
// component=PromoCTA
import figma from 'figma'
const instance = figma.selectedInstance
const p0 = instance.getString("Label")
const p1 = instance.getBoolean("Show icon")
const p2 = instance.getEnum("Treatment", {"Ink": "Ink", "Orange": "Orange", "Cream": "Cream"})
const c0 = instance.findInstance("Icon")
const s0 = c0 && c0.type === 'INSTANCE' ? c0.executeTemplate().example : undefined
export default {
  example: figma.code`PromoCTA({
    "Label": ${JSON.stringify(p0)},
    "Show icon": ${p1 ? 'true' : 'false'},
    "Treatment": ${JSON.stringify(p2)}
  }, {
    ${s0 ? figma.code`"Icon": ${s0},` : ''}
  })`,
  id: "sac-promocta",
  imports: ["import { PromoCTA } from \"./design-system/automation/runtime/components\";"],
  metadata: { nestable: true }
}
