import { stripHtml } from "../strip-html"

describe("stripHtml", () => {
  it("turns paragraphs into blank lines and line breaks into newlines", () => {
    expect(stripHtml("<p>Erster Absatz.</p><p>Zweiter<br/>Zeile zwei</p>")).toBe(
      "Erster Absatz.\n\nZweiter\nZeile zwei"
    )
  })

  it("drops script and style blocks with their content, and comments", () => {
    expect(stripHtml('<p>Rad</p><script type="x">alert("x")</script><style>p{}</style><!-- c -->ok')).toBe("Rad\n\nok")
    expect(stripHtml("Text<script>alert(1)")).toBe("Text")
  })

  it("decodes entities after removing tags, so encoded markup stays text", () => {
    expect(stripHtml("Cerv&eacute;lo &amp; Wilier &#8211; &#x20AC; 5&nbsp;kg &uuml;")).toBe("Cerv&eacute;lo & Wilier – € 5 kg ü")
    expect(stripHtml("&lt;script&gt;alert(1)&lt;/script&gt;")).toBe("<script>alert(1)</script>")
  })

  it("keeps plain text, lists as dashes, and collapses whitespace", () => {
    expect(stripHtml("  Nur   Text \r\n\r\n\r\n zweite Zeile ")).toBe("Nur Text\n\nzweite Zeile")
    expect(stripHtml("<ul><li>Carbon</li><li>Di2</li></ul>")).toBe("- Carbon\n- Di2")
    expect(stripHtml("a < b and <unclosed")).toBe("a < b and")
    expect(stripHtml(null)).toBe("")
  })
})
