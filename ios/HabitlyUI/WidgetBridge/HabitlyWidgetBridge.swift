import Foundation
import React
import WidgetKit

/// JS -> native bridge for the widget snapshot (used by src/services/widgets/widgetBridge.ts).
/// Writes to the App Group so the widget extension can read it, then reloads widget timelines.
/// The JSON is validated first, so widgets never read a broken or unknown-version snapshot.
@objc(HabitlyWidgetBridge)
final class HabitlyWidgetBridge: NSObject {

  @objc static func requiresMainQueueSetup() -> Bool { false }

  @objc(setSnapshot:resolver:rejecter:)
  func setSnapshot(_ json: String,
                   resolver resolve: @escaping RCTPromiseResolveBlock,
                   rejecter reject: @escaping RCTPromiseRejectBlock) {
    guard WidgetSnapshot.decode(json) != nil else {
      reject("E_INVALID_SNAPSHOT", "Widget snapshot is missing fields or has an unsupported version", nil)
      return
    }
    guard let defaults = WidgetSnapshotStore.defaults else {
      reject("E_NO_APP_GROUP", "App Group \(WidgetSnapshotStore.appGroupId) is not set up for this target", nil)
      return
    }
    defaults.set(json, forKey: WidgetSnapshotStore.snapshotKey)
    reloadWidgets()
    resolve(true)
  }

  @objc(clearSnapshot:rejecter:)
  func clearSnapshot(_ resolve: @escaping RCTPromiseResolveBlock,
                     rejecter reject: @escaping RCTPromiseRejectBlock) {
    guard let defaults = WidgetSnapshotStore.defaults else {
      resolve(false)
      return
    }
    defaults.removeObject(forKey: WidgetSnapshotStore.snapshotKey)
    reloadWidgets()
    resolve(true)
  }

  @objc(getSnapshot:rejecter:)
  func getSnapshot(_ resolve: @escaping RCTPromiseResolveBlock,
                   rejecter reject: @escaping RCTPromiseRejectBlock) {
    resolve(WidgetSnapshotStore.loadRaw())
  }

  /// Number of Habitly widgets the user has placed (Home Screen and Lock Screen); -1 if unknown.
  @objc(getInstalledWidgetCount:rejecter:)
  func getInstalledWidgetCount(_ resolve: @escaping RCTPromiseResolveBlock,
                               rejecter reject: @escaping RCTPromiseRejectBlock) {
    WidgetCenter.shared.getCurrentConfigurations { result in
      switch result {
      case .success(let widgets): resolve(widgets.count)
      case .failure: resolve(-1)
      }
    }
  }

  private func reloadWidgets() {
    // Reloads requested while the app is in the foreground do not count against WidgetKit's budget.
    WidgetCenter.shared.reloadAllTimelines()
  }
}
