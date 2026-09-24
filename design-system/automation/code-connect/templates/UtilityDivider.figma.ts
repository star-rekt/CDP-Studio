// url=https://www.figma.com/design/ioB3sP8LwBiTUPQN7jlF81/Figma_Automation_tests?node-id=172-2966
// source=design-system/automation/runtime/components.ts
// component=UtilityDivider
import figma from 'figma'
const instance = figma.selectedInstance
const p0 = instance.getEnum("Treatment", {"Rule": "Rule", "Brush": "Brush", "TornPaper": "TornPaper"})
const p1 = instance.getEnum("Tone", {"Ink": "Ink", "Cream": "Cream"})
const c0 = instance.findInstance("Brush")
const s0 = c0 && c0.type === 'INSTANCE' ? c0.executeTemplate().example : undefined
const c1 = instance.findInstance("TornPaper")
const s1 = c1 && c1.type === 'INSTANCE' ? c1.executeTemplate().example : undefined
export default {
  example: figma.code`UtilityDivider({
    "Treatment": ${JSON.stringify(p0)},
    "Tone": ${JSON.stringify(p1)}
  }, {
    ${s0 ? figma.code`"Brush": ${s0},` : ''}
    ${s1 ? figma.code`"TornPaper": ${s1},` : ''}
  })`,
  id: "sac-utilitydivider",
  imports: ["import { UtilityDivider } from \"./design-system/automation/runtime/components\";"],
  metadata: { nestable: true }
}
