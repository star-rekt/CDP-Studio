// url=https://www.figma.com/design/ioB3sP8LwBiTUPQN7jlF81/Figma_Automation_tests?node-id=172-4927
// source=design-system/automation/runtime/components.ts
// component=ChannelSiteModule
import figma from 'figma'
const instance = figma.selectedInstance
const p0 = instance.getString("Headline")
const p1 = instance.getString("Code and dates")
const p2 = instance.getEnum("Placement", {"Hero": "Hero", "GT": "GT", "CB": "CB", "CPLP": "CPLP"})
const p3 = instance.getEnum("State", {"Launch": "Launch", "EndsToday": "EndsToday"})
const c0 = instance.findInstance("Composition")
const s0 = c0 && c0.type === 'INSTANCE' ? c0.executeTemplate().example : undefined
const c1 = instance.findInstance("CTA")
const s1 = c1 && c1.type === 'INSTANCE' ? c1.executeTemplate().example : undefined
const c2 = instance.findInstance("Urgency")
const s2 = c2 && c2.type === 'INSTANCE' ? c2.executeTemplate().example : undefined
export default {
  example: figma.code`ChannelSiteModule({
    "Headline": ${JSON.stringify(p0)},
    "Code and dates": ${JSON.stringify(p1)},
    "Placement": ${JSON.stringify(p2)},
    "State": ${JSON.stringify(p3)}
  }, {
    ${s0 ? figma.code`"Composition": ${s0},` : ''}
    ${s1 ? figma.code`"CTA": ${s1},` : ''}
    ${s2 ? figma.code`"Urgency": ${s2},` : ''}
  })`,
  id: "sac-channelsitemodule",
  imports: ["import { ChannelSiteModule } from \"./design-system/automation/runtime/components\";"],
  metadata: { nestable: true }
}
