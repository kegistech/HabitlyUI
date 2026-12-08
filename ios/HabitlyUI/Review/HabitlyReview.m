#import <React/RCTBridgeModule.h>

// Exposes the Swift HabitlyReview class to React Native (runs through the
// New Architecture interop layer). See HabitlyReview.swift.
@interface RCT_EXTERN_MODULE(HabitlyReview, NSObject)

RCT_EXTERN_METHOD(requestReview:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)

@end
