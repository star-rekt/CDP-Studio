// url=https://www.figma.com/design/ioB3sP8LwBiTUPQN7jlF81/Figma_Automation_tests?node-id=172-12494
// source=design-system/automation/runtime/components.ts
// component=ChannelTextLink
import figma from 'figma'
const instance = figma.selectedInstance
const p0 = instance.getString("Copy")
const p1 = instance.getString("Destination")
const p2 = instance.getEnum("Channel", {"Affiliate": "Affiliate", "SocialCopy": "SocialCopy"})
export default {
  example: figma.code`ChannelTextLink({
    "Copy": ${JSON.stringify(p0)},
    "Destination": ${JSON.stringify(p1)},
    "Channel": ${JSON.stringify(p2)}
  }, {
    
  })`,
  id: "sac-channeltextlink",
  imports: ["import { ChannelTextLink } from \"./design-system/automation/runtime/components\";"],
  metadata: { nestable: true }
}
