Pod::Spec.new do |s|
  s.name           = 'AppleMusic'
  s.version        = '1.0.0'
  s.summary        = 'Apple Music library access'
  s.description    = s.summary
  s.license        = 'MIT'
  s.author         = 'Kris'
  s.homepage       = 'https://developer.apple.com/musickit/'
  s.platforms      = { :ios => '16.4' }
  s.source         = { :git => '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks = 'MusicKit'
  s.source_files = '**/*.{h,m,swift}'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
end
