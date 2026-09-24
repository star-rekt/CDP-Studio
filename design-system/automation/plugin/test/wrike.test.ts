// @vitest-environment jsdom
import { describe,it,expect,vi } from "vitest";
import { normalizeProjectLink, descriptionText, fetchProjectBrief } from "../src/integrations/wrike";
describe("Wrike project links",()=>{
  it.each(["https://www.wrike.com/open.htm?id=1234","https://www.wrike.com/workspace.htm#fid=1234","https://app-eu.wrike.com/open.htm?id=1234"])("normalizes %s",link=>expect(normalizeProjectLink(link)).toBe("https://www.wrike.com/open.htm?id=1234"));
  it.each(["https://wrike.com.evil.test/open.htm?id=1234","http://www.wrike.com/open.htm?id=1234","https://evil.test/","https://user:pass@www.wrike.com/open.htm?id=1234","https://www.wrike.com/open.htm?id=oops"])("rejects invalid origin or identifier %s",link=>expect(()=>normalizeProjectLink(link)).toThrow());
  it("converts rich descriptions to readable inert text",()=>expect(descriptionText('<h2>Bump brief</h2><p>Extra 20% off<br>Code: WINTER20</p><script>alert(1)</script><img src="https://evil.test/pixel">')).toBe("Bump brief\nExtra 20% off\nCode: WINTER20"));
});
describe("Wrike fetch",()=>{
  it("keeps deep headings and table cells separated",()=>expect(descriptionText('<h5>Offer</h5><p>20% off</p><table><tr><td>Code:</td><td>CHILLY20</td></tr></table>')).toBe('Offer\n20% off\nCode: CHILLY20'));
  it("resolves the permalink then fetches full project details, keeping the token out of URLs",async()=>{
    const fetcher=vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({data:[{id:"IEABC"}]}))).mockResolvedValueOnce(new Response(JSON.stringify({data:[{id:"IEABC",title:"Campaign",description:"<p>Extra 20% off</p>"}]})));
    const brief=await fetchProjectBrief("https://www.wrike.com/open.htm?id=1234","test-secret","app-eu.wrike.com",fetcher);
    expect(brief.body).toBe("Extra 20% off");expect(fetcher.mock.calls[0][0]).toContain("https://app-eu.wrike.com/api/v4/folders?permalink=");
    expect(fetcher.mock.calls[1][0]).toBe("https://app-eu.wrike.com/api/v4/folders/IEABC");
    for(const [url,options]of fetcher.mock.calls){expect(url).not.toContain("test-secret");expect(options.headers.Authorization).toBe("Bearer test-secret");expect(options.redirect).toBe("error");}
  });
  it.each([401,403,404,429,500])("reports HTTP %s without echoing server secrets",async status=>{
    const fetcher=vi.fn().mockResolvedValue(new Response("private diagnostic",{status}));
    await expect(fetchProjectBrief("https://www.wrike.com/open.htm?id=1234","secret","www.wrike.com",fetcher)).rejects.not.toThrow("private diagnostic");
  });
  it("does not request anything for an untrusted link",async()=>{
    const fetcher=vi.fn();await expect(fetchProjectBrief("https://evil.test/?id=1234","secret","www.wrike.com",fetcher)).rejects.toThrow();expect(fetcher).not.toHaveBeenCalled();
  });
  it("does not silently generate from an empty description",async()=>{
    const fetcher=vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({data:[{id:"IEABC"}]}))).mockResolvedValueOnce(new Response(JSON.stringify({data:[{id:"IEABC",description:""}]})));
    await expect(fetchProjectBrief("https://www.wrike.com/open.htm?id=1234","secret","www.wrike.com",fetcher)).rejects.toThrow("description is empty");
  });
});
