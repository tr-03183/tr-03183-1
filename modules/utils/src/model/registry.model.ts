import * as path from "node:path";

/** Maps the path of every generated OSCAL file (relative to the registry file) to the uuid of the document. */
export type Registry = { [path: string]: string };

function normalize(filePath: string): string {
    return path.posix.normalize(filePath.replaceAll("\\", "/"));
}

/**
 * Returns the link to the OSCAL file with the given document uuid, relative to the file that is being
 * generated (fromPath, as in the registry), or undefined if the registry doesn't know the uuid.
 */
export function relativeLink(registry: Registry, fromPath: string, uuid: string): string | undefined {
    const target = Object.keys(registry).find(file => registry[file] === uuid);
    if (target === undefined) {
        return undefined;
    }
    return path.posix.relative(path.posix.dirname(normalize(fromPath)), normalize(target));
}

/**
 * Points the rlink of a back-matter resource to the OSCAL file the registry holds for the resource's uuid.
 * Resources that are not in the registry (e.g. external documents) are returned unchanged.
 */
export function linkResource<T extends { uuid: string }>(registry: Registry, fromPath: string, resource: T): T {
    const href = relativeLink(registry, fromPath, resource.uuid);
    if (href === undefined) {
        return resource;
    }
    return { ...resource, rlinks: [{ href, mediaType: "application/json" }] };
}

/**
 * Removes the back-matter resources of a serialized OSCAL document that nothing references with "#uuid"
 * (links, imports, source/target resources, ...). An empty back-matter is removed as a whole.
 */
export function removeUnusedBackMatter(json: string): string {
    const document = JSON.parse(json);
    const root = document[Object.keys(document).find(key => key !== "$schema") as string];
    const resources: any[] | undefined = root?.["back-matter"]?.resources;
    if (resources === undefined) {
        return json;
    }

    const references = new Set<string>();
    const collect = (value: any): void => {
        if (typeof value === "string") {
            if (value.startsWith("#")) {
                references.add(value.substring(1));
            }
        } else if (Array.isArray(value)) {
            value.forEach(collect);
        } else if (value !== null && typeof value === "object") {
            Object.entries(value).filter(([key]) => key !== "back-matter").forEach(([, entry]) => collect(entry));
        }
    };
    collect(root);

    const used = resources.filter(resource => references.has(resource.uuid));
    if (used.length > 0) {
        root["back-matter"].resources = used;
    } else {
        delete root["back-matter"];
    }
    return JSON.stringify(document, null, 2);
}
