// url=https://www.figma.com/design/ioB3sP8LwBiTUPQN7jlF81/Figma_Automation_tests?node-id=172-8467
// source=design-system/automation/runtime/components.ts
// component=ChannelSocial
import figma from 'figma'
const instance = figma.selectedInstance
const p0 = instance.getEnum("Format", {"Square": "Square", "Portrait": "Portrait", "Story": "Story"})
const p1 = instance.getEnum("Direction", {"PhotoLed": "PhotoLed", "GraphicLed": "GraphicLed"})
const c0 = instance.findInstance("SAC Logo")
const s0 = c0 && c0.type === 'INSTANCE' ? c0.executeTemplate().example : undefined
const c1 = instance.findInstance("Composition")
const s1 = c1 && c1.type === 'INSTANCE' ? c1.executeTemplate().example : undefined
export default {
  example: figma.code`ChannelSocial({
    "Format": ${JSON.stringify(p0)},
    "Direction": ${JSON.stringify(p1)}
  }, {
    ${s0 ? figma.code`"SAC Logo": ${s0},` : ''}
    ${s1 ? figma.code`"Composition": ${s1},` : ''}
  })`,
  id: "sac-channelsocial",
  imports: ["import { ChannelSocial } from \"./design-system/automation/runtime/components\";"],
  metadata: { nestable: true }
}
