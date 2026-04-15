import ExpoModulesCore
import AVFoundation
import CoreImage
import UIKit

public class HDRThumbnailsModule: Module {
  public func definition() -> ModuleDefinition {
    Name("HDRThumbnails")

    AsyncFunction("getThumbnail") { (sourceUri: String, timeMs: Int, quality: Double) -> [String: Any] in
      guard let url = URL(string: sourceUri) ?? URL(fileURLWithPath: sourceUri) as URL? else {
        throw Exception(name: "ERR_INVALID_URI", description: "Invalid video URI")
      }

      let asset = AVURLAsset(url: url)
      let generator = AVAssetImageGenerator(asset: asset)
      generator.appliesPreferredTrackTransform = true
      generator.requestedTimeToleranceAfter = .zero

      let time = CMTimeMake(value: Int64(timeMs), timescale: 1000)
      if time < asset.duration {
        generator.requestedTimeToleranceBefore = .zero
      }

      let cgImage = try generator.copyCGImage(at: time, actualTime: nil)

      // Tone-map HDR to SDR using Core Image
      // CIContext rendering to sRGB color space performs automatic tone mapping
      let ciImage = CIImage(cgImage: cgImage)
      let context = CIContext(options: [.workingColorSpace: CGColorSpace(name: CGColorSpace.linearSRGB)!])
      let srgbColorSpace = CGColorSpace(name: CGColorSpace.sRGB)!

      let toneMappedCG = context.createCGImage(
        ciImage,
        from: ciImage.extent,
        format: .RGBA8,
        colorSpace: srgbColorSpace
      )

      let finalImage = UIImage(cgImage: toneMappedCG ?? cgImage)

      // Save to cache
      let cacheDir = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask).first!
        .appendingPathComponent("HDRThumbnails")
      try FileManager.default.createDirectory(at: cacheDir, withIntermediateDirectories: true)

      let fileName = UUID().uuidString + ".jpg"
      let fileUrl = cacheDir.appendingPathComponent(fileName)

      guard let jpegData = finalImage.jpegData(compressionQuality: CGFloat(quality)) else {
        throw Exception(name: "ERR_IMAGE_DATA", description: "Failed to create JPEG data")
      }

      try jpegData.write(to: fileUrl, options: .atomic)

      return [
        "uri": fileUrl.absoluteString,
        "width": finalImage.size.width,
        "height": finalImage.size.height
      ]
    }
  }
}
