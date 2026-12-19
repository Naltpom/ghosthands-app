Pod::Spec.new do |s|
  s.name           = 'MidiInput'
  s.version        = '0.1.0'
  s.summary        = 'Notes jouées sur un clavier MIDI branché au téléphone'
  s.description    = 'Notes jouées sur un clavier MIDI branché au téléphone, pour le mode attente de Ghost Hands'
  s.license        = 'UNLICENSED'
  s.author         = 'Chapote'
  s.homepage       = 'https://music.chapote.fr'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks     = 'CoreMIDI'
  s.source_files   = '**/*.{h,m,swift}'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES', 'SWIFT_COMPILATION_MODE' => 'wholemodule' }
end
