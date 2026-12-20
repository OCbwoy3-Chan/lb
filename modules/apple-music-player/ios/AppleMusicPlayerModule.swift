import ExpoModulesCore
import MediaPlayer

public class AppleMusicPlayerModule: Module {
  public func definition() -> ModuleDefinition {
    Name("AppleMusicPlayer")

    AsyncFunction("getStateAsync") { () -> [String: Any]? in
      guard MPMediaLibrary.authorizationStatus() == .authorized else { return nil }
      let player = MPMusicPlayerController.applicationMusicPlayer
      guard let item = player.nowPlayingItem else { return nil }

      return [
        "id": String(item.persistentID),
        "title": item.title ?? "",
        "artist": item.artist ?? "",
        "hasArtwork": item.artwork != nil,
        "isPlaying": player.playbackState == .playing
      ]
    }.runOnQueue(.main)

    AsyncFunction("playSongAsync") { (id: String, promise: Promise) in
      guard MPMediaLibrary.authorizationStatus() == .authorized else {
        promise.reject("ERR_MUSIC_PERMISSION", "Apple Music access is required.")
        return
      }

      guard let persistentID = UInt64(id) else {
        promise.reject("ERR_MUSIC_SONG", "Invalid song identifier.")
        return
      }

      let query = MPMediaQuery.songs()
      query.addFilterPredicate(MPMediaPropertyPredicate(
        value: NSNumber(value: persistentID),
        forProperty: MPMediaItemPropertyPersistentID
      ))

      guard let song = query.items?.first else {
        promise.reject("ERR_MUSIC_SONG", "The song is no longer in your library.")
        return
      }

      // Queue library songs using the app's player, including protected and cloud items.
      let player = MPMusicPlayerController.applicationMusicPlayer
      let queue = MPMusicPlayerMediaItemQueueDescriptor(query: MPMediaQuery.songs())
      queue.startItem = song
      player.setQueue(with: queue)
      self.prepareAndPlay(player, promise: promise)
    }.runOnQueue(.main)

    AsyncFunction("toggleAsync") { (promise: Promise) in
      guard MPMediaLibrary.authorizationStatus() == .authorized else {
        promise.reject("ERR_MUSIC_PERMISSION", "Apple Music access is required.")
        return
      }

      let player = MPMusicPlayerController.applicationMusicPlayer
      if player.playbackState == .playing {
        player.pause()
        promise.resolve(nil)
      } else if player.isPreparedToPlay {
        player.play()
        promise.resolve(nil)
      } else {
        self.prepareAndPlay(player, promise: promise)
      }
    }.runOnQueue(.main)

    AsyncFunction("skipNextAsync") { (promise: Promise) in
      guard MPMediaLibrary.authorizationStatus() == .authorized else {
        promise.reject("ERR_MUSIC_PERMISSION", "Apple Music access is required.")
        return
      }

      MPMusicPlayerController.applicationMusicPlayer.skipToNextItem()
      promise.resolve(nil)
    }.runOnQueue(.main)
  }

  private func prepareAndPlay(_ player: MPMusicPlayerController, promise: Promise) {
    player.prepareToPlay { error in
      DispatchQueue.main.async {
        if let error {
          promise.reject(error)
          return
        }
        player.play()
        promise.resolve(nil)
      }
    }
  }
}
