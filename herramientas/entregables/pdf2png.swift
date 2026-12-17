import PDFKit
import AppKit
let args = CommandLine.arguments
guard args.count >= 3, let doc = PDFDocument(url: URL(fileURLWithPath: args[1])) else { print("uso: pdf2png entrada.pdf prefijo [ancho]"); exit(1) }
let ancho = args.count > 3 ? CGFloat(Double(args[3]) ?? 1600) : 1600
for i in 0..<doc.pageCount {
  guard let page = doc.page(at: i) else { continue }
  let r = page.bounds(for: .mediaBox)
  let s = ancho / r.width
  let size = NSSize(width: r.width * s, height: r.height * s)
  let img = page.thumbnail(of: size, for: .mediaBox)
  guard let tiff = img.tiffRepresentation, let rep = NSBitmapImageRep(data: tiff), let png = rep.representation(using: .png, properties: [:]) else { continue }
  try? png.write(to: URL(fileURLWithPath: "\(args[2])_\(i + 1).png"))
}
print("páginas:", doc.pageCount)
