import { FieldNode, GraphQLResolveInfo, SelectionNode } from "graphql";

type Mapping = Record<string, any>;

/**
 * Builds a Prisma select object from GraphQL selections.
 */
function buildSelect(
    selections: readonly SelectionNode[],
    mappings: Mapping = {}
): Record<string, any> {
    const select: Record<string, any> = {};

    for (const selection of selections) {
        if (selection.kind !== "Field") continue;

        const fieldName = selection.name.value;

        // Ignore GraphQL meta fields
        if (fieldName.startsWith("__")) {
            continue;
        }

        // Custom mapping (GraphQL -> Prisma)
        if (mappings[fieldName]) {
            const mapping = mappings[fieldName];

            if (mapping.value !== undefined) {
                select[mapping.key] = mapping.value;
            } else {
                select[mapping.key] = true;
            }

            continue;
        }

        // Nested relation
        if (selection.selectionSet) {
            select[fieldName] = {
                select: buildSelect(
                    selection.selectionSet.selections,
                    mappings
                ),
            };
            continue;
        }

        // Scalar field
        select[fieldName] = true;
    }

    return select;
}

/**
 * Generates Prisma select object from GraphQLResolveInfo.
 */
export function getPrismaSelect(
    info: GraphQLResolveInfo,
    rootField?: string,
    mappings: Mapping = {}
) {
    let selections = info.fieldNodes[0]?.selectionSet?.selections ?? [];

    // Handle nested root field (e.g. data, user)
    if (rootField) {
        const field = selections.find(
            (selection): selection is FieldNode =>
                selection.kind === "Field" &&
                selection.name.value === rootField
        );

        if (!field?.selectionSet) {
            return {};
        }

        selections = field.selectionSet.selections;
    }

    return buildSelect(selections, mappings);
}