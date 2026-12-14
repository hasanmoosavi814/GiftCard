import { Type } from "@nestjs/common";
import { Field, Int, InputType, ObjectType } from "@nestjs/graphql";
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from "@giftcard/config";
import { Max, Min, IsInt, IsOptional } from "class-validator";

@InputType({ description: "Offset pagination accepted by every list query." })
export class PaginationInput {
  @Field(() => Int, { nullable: true, defaultValue: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  skip?: number;

  @Field(() => Int, { nullable: true, defaultValue: DEFAULT_PAGE_SIZE })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(MAX_PAGE_SIZE)
  take?: number;
}

export interface IPaginated<TNode> {
  nodes: TNode[];
  totalCount: number;
  hasMore: boolean;
}

/**
 * Builds a concrete `XConnection`-style object type for a node type.
 *
 * Code-first GraphQL has no generics, so each list gets a generated class
 * with a stable schema name (e.g. `ProductPage`).
 */
export function Paginated<TNode>(
  classRef: Type<TNode>,
): Type<IPaginated<TNode>> {
  @ObjectType(`${classRef.name}Page`, { isAbstract: false })
  class PaginatedType implements IPaginated<TNode> {
    @Field(() => [classRef], { description: "Items on the requested page." })
    nodes!: TNode[];

    @Field(() => Int, { description: "Total rows matching the filter." })
    totalCount!: number;

    @Field(() => Boolean, { description: "True when more pages remain." })
    hasMore!: boolean;
  }

  return PaginatedType as Type<IPaginated<TNode>>;
}
