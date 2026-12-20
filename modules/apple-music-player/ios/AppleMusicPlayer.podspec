Pod::Spec.new do |s|
  s.name           = 'AppleMusicPlayer'
  s.version        = '1.0.0'
  s.summary        = 'Playback of songs from the iOS music library'
  s.description    = s.summary
  s.author         = 'Listening Buddies'
  s.homepage       = 'https://expo.dev'
  s.license        = 'MIT'
  s.platforms      = { :ios => '16.4' }
  s.source         = { :git => '' }
  s.static_framework = true
  s.swift_version  = '5.9'
  s.dependency 'ExpoModulesCore'
  s.frameworks     = 'MediaPlayer'
  s.source_files   = '**/*.swift'
end
