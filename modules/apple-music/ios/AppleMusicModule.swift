import ExpoModulesCore
import MusicKit

public class AppleMusicModule: Module {
  public func definition() -> ModuleDefinition {
    Name("AppleMusicLibrary")

    AsyncFunction("requestAccess") { () async -> Bool in
      return await MusicAuthorization.request() == .authorized
    }

    AsyncFunction("getSongCount") { () async throws -> Int? in
      guard MusicAuthorization.currentStatus == .authorized else {
        return nil
      }

      var request = MusicLibraryRequest<Song>()
      request.includeOnlyDownloadedContent = false
      var songs = try await request.response().items
      var count = songs.count

      while let next = try await songs.nextBatch() {
        count += next.count
        songs = next
      }

      return count
    }
  }
}
