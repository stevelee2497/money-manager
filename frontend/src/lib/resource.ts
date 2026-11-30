import type { Resource } from "@angular/core";

/** `resource.value()` throws while the resource is in error state; this returns undefined instead. */
export const valueOf = <T>(resource: Resource<T>) => (resource.hasValue() ? resource.value() : undefined);
