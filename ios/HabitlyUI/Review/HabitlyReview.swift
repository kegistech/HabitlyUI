import Foundation
import React
import StoreKit
import UIKit

/// App Store rating prompt (StoreKit), used by src/services/review/inAppReview.ts.
/// iOS decides whether the prompt really appears (at most 3 times in 365 days, never in
/// TestFlight, the user can turn it off) and never says, so this resolves `true` once the
/// request was made and `false` when there is no active window. It never rejects.
@objc(HabitlyReview)
final class HabitlyReview: NSObject {

  @objc static func requiresMainQueueSetup() -> Bool { false }

  @objc(requestReview:rejecter:)
  func requestReview(_ resolve: @escaping RCTPromiseResolveBlock,
                     rejecter reject: @escaping RCTPromiseRejectBlock) {
    DispatchQueue.main.async {
      let scene = UIApplication.shared.connectedScenes
        .compactMap { $0 as? UIWindowScene }
        .first { $0.activationState == .foregroundActive }
      guard let scene else {
        resolve(false)
        return
      }
      SKStoreReviewController.requestReview(in: scene)
      resolve(true)
    }
  }
}
