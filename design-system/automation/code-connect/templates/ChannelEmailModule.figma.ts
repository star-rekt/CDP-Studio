// url=https://www.figma.com/design/ioB3sP8LwBiTUPQN7jlF81/Figma_Automation_tests?node-id=172-7818
// source=design-system/automation/runtime/components.ts
// component=ChannelEmailModule
import figma from 'figma'
const instance = figma.selectedInstance
const p0 = instance.getString("Top banner")
const p1 = instance.getEnum("Section", {"Hero": "Hero", "CategoryGrid": "CategoryGrid", "BrandGrid": "BrandGrid", "ProductRecs": "ProductRecs"})
const p2 = instance.getEnum("Phase", {"Launch": "Launch", "Sustain": "Sustain", "Urgency": "Urgency"})
const c0 = instance.findInstance("SAC Logo")
const s0 = c0 && c0.type === 'INSTANCE' ? c0.executeTemplate().example : undefined
const c1 = instance.findInstance("Composition")
const s1 = c1 && c1.type === 'INSTANCE' ? c1.executeTemplate().example : undefined
const c2 = instance.findInstance("Grid")
const s2 = c2 && c2.type === 'INSTANCE' ? c2.executeTemplate().example : undefined
export default {
  example: figma.code`ChannelEmailModule({
    "Top banner": ${JSON.stringify(p0)},
    "Section": ${JSON.stringify(p1)},
    "Phase": ${JSON.stringify(p2)}
  }, {
    ${s0 ? figma.code`"SAC Logo": ${s0},` : ''}
    ${s1 ? figma.code`"Composition": ${s1},` : ''}
    ${s2 ? figma.code`"Grid": ${s2},` : ''}
  })`,
  id: "sac-channelemailmodule",
  imports: ["import { ChannelEmailModule } from \"./design-system/automation/runtime/components\";"],
  metadata: { nestable: true }
}
