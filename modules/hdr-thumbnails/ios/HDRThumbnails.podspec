Pod::Spec.new do |s|
  s.name           = 'HDRThumbnails'
  s.version        = '1.0.0'
  s.summary        = 'HDR-aware video thumbnail generation for Expo'
  s.description    = 'Generates properly tone-mapped thumbnails from HDR videos'
  s.author         = ''
  s.homepage       = 'https://github.com/example'
  s.license        = 'MIT'
  s.platforms      = { :ios => '15.1' }
  s.source         = { :git => '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.source_files = '**/*.{h,m,mm,swift,hpp,cpp}'
end
