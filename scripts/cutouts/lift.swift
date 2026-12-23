// scripts/cutouts/lift.swift: the subject of each picture, as a mask, from
// macOS's Vision. `lift <folder to write to> <pictures...>`; see make.py.
import Foundation
import Vision
import CoreImage
let args = CommandLine.arguments
let ctx = CIContext()
for path in args.dropFirst(2) {
  let url = URL(fileURLWithPath: path)
  guard let image = CIImage(contentsOf: url) else { print("no image", path); continue }
  let handler = VNImageRequestHandler(ciImage: image)
  let request = VNGenerateForegroundInstanceMaskRequest()
  do {
    try handler.perform([request])
    guard let r = request.results?.first else { print("no subject", url.lastPathComponent); continue }
    let mask = try r.generateScaledMaskForImage(forInstances: r.allInstances, from: handler)
    let out = URL(fileURLWithPath: args[1]).appendingPathComponent(url.deletingPathExtension().lastPathComponent + ".png")
    try ctx.writePNGRepresentation(of: CIImage(cvPixelBuffer: mask), to: out, format: .L8, colorSpace: CGColorSpace(name: CGColorSpace.linearGray)!)
    print(url.lastPathComponent, "instances", r.allInstances.count)
  } catch { print("failed", url.lastPathComponent, error.localizedDescription) }
}
