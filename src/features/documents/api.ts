import { baseApi } from "@/lib/api/baseApi";
import { API_TAGS } from "@/lib/api/tags";
import type { PaginationMeta } from "@/lib/api/types";
import type {
  CompleteUploadRequest,
  CreateDocumentPayload,
  DocumentDto,
  DownloadUrlResponse,
  GetDocumentsParams,
  PaginatedDocuments,
  UpdateDocumentPayload,
  UploadUrlRequest,
  UploadUrlResponse,
  VersionContentDto,
  VersionDto,
} from "./types";

type PaginatedApiShape<T> = {
  data: T[];
  meta: PaginationMeta & { totalPages?: number; hasNext?: boolean; hasPrev?: boolean };
};

type NormalizedPaginated<T> = {
  items: T[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
};

function normalizePaginated<T>(response: PaginatedApiShape<T> | T[]): NormalizedPaginated<T> {
  if (Array.isArray(response)) {
    const items = response;
    return {
      items,
      meta: {
        page: 1,
        pageSize: items.length,
        total: items.length,
        totalPages: 1,
        hasNext: false,
        hasPrev: false,
      },
    };
  }
  const totalPages =
    response.meta.totalPages ??
    Math.max(1, Math.ceil((response.meta.total || 0) / (response.meta.pageSize || 1)));
  const page = response.meta.page ?? 1;
  return {
    items: response.data,
    meta: {
      page,
      pageSize: response.meta.pageSize,
      total: response.meta.total,
      totalPages,
      hasNext: response.meta.hasNext ?? page < totalPages,
      hasPrev: response.meta.hasPrev ?? page > 1,
    },
  };
}

export const documentsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getDocuments: build.query<PaginatedDocuments, GetDocumentsParams>({
      query: ({ workspaceId, ...params }) => ({
        url: `/workspaces/${encodeURIComponent(workspaceId)}/documents`,
        method: "GET",
        params: {
          page: params.page,
          pageSize: params.pageSize,
          search: params.search || undefined,
          status: params.status,
          sort: params.sort,
          order: params.order,
        },
      }),
      transformResponse: (response: PaginatedApiShape<DocumentDto> | DocumentDto[]) =>
        normalizePaginated(response),
      providesTags: (result, _error, args) => [
        { type: API_TAGS.Document, id: `WORKSPACE_${args.workspaceId}_LIST` },
        ...(result?.items.map((d) => ({ type: API_TAGS.Document, id: d.id })) ?? []),
        API_TAGS.Document,
      ],
    }),

    getDocument: build.query<DocumentDto, { workspaceId: string; documentId: string }>({
      query: ({ workspaceId, documentId }) => ({
        url: `/workspaces/${encodeURIComponent(workspaceId)}/documents/${encodeURIComponent(documentId)}`,
        method: "GET",
      }),
      providesTags: (_result, _error, { documentId }) => [{ type: API_TAGS.Document, id: documentId }],
    }),

    createDocument: build.mutation<DocumentDto, { workspaceId: string; body: CreateDocumentPayload }>({
      query: ({ workspaceId, body }) => ({
        url: `/workspaces/${encodeURIComponent(workspaceId)}/documents`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, _error, { workspaceId }) => [
        { type: API_TAGS.Document, id: `WORKSPACE_${workspaceId}_LIST` },
        API_TAGS.Document,
        API_TAGS.Dashboard,
      ],
    }),

    updateDocument: build.mutation<
      DocumentDto,
      { workspaceId: string; documentId: string; body: UpdateDocumentPayload }
    >({
      query: ({ workspaceId, documentId, body }) => ({
        url: `/workspaces/${encodeURIComponent(workspaceId)}/documents/${encodeURIComponent(documentId)}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, _error, { workspaceId, documentId }) => [
        { type: API_TAGS.Document, id: documentId },
        { type: API_TAGS.Document, id: `WORKSPACE_${workspaceId}_LIST` },
        API_TAGS.Document,
        { type: API_TAGS.Dashboard, id: workspaceId },
        API_TAGS.Dashboard,
      ],
    }),

    archiveDocument: build.mutation<DocumentDto, { workspaceId: string; documentId: string }>({
      query: ({ workspaceId, documentId }) => ({
        url: `/workspaces/${encodeURIComponent(workspaceId)}/documents/${encodeURIComponent(documentId)}/archive`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, { workspaceId, documentId }) => [
        { type: API_TAGS.Document, id: documentId },
        { type: API_TAGS.Document, id: `WORKSPACE_${workspaceId}_LIST` },
        API_TAGS.Document,
        { type: API_TAGS.Dashboard, id: workspaceId },
        API_TAGS.Dashboard,
      ],
    }),

    unarchiveDocument: build.mutation<DocumentDto, { workspaceId: string; documentId: string }>({
      query: ({ workspaceId, documentId }) => ({
        url: `/workspaces/${encodeURIComponent(workspaceId)}/documents/${encodeURIComponent(documentId)}/unarchive`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, { workspaceId, documentId }) => [
        { type: API_TAGS.Document, id: documentId },
        { type: API_TAGS.Document, id: `WORKSPACE_${workspaceId}_LIST` },
        API_TAGS.Document,
        { type: API_TAGS.Dashboard, id: workspaceId },
        API_TAGS.Dashboard,
      ],
    }),

    deleteDocument: build.mutation<{ deleted: boolean }, { workspaceId: string; documentId: string }>({
      query: ({ workspaceId, documentId }) => ({
        url: `/workspaces/${encodeURIComponent(workspaceId)}/documents/${encodeURIComponent(documentId)}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, { workspaceId, documentId }) => [
        { type: API_TAGS.Document, id: documentId },
        { type: API_TAGS.Document, id: `WORKSPACE_${workspaceId}_LIST` },
        API_TAGS.Document,
        API_TAGS.Dashboard,
      ],
    }),

    getDocumentVersions: build.query<VersionDto[], { workspaceId: string; documentId: string }>({
      query: ({ workspaceId, documentId }) => ({
        url: `/workspaces/${encodeURIComponent(workspaceId)}/documents/${encodeURIComponent(documentId)}/versions`,
        method: "GET",
      }),
      providesTags: (result, _error, { documentId }) => [
        { type: API_TAGS.Version, id: `DOCUMENT_${documentId}_LIST` },
        ...(result?.map((v) => ({ type: API_TAGS.Version, id: v.id })) ?? []),
        API_TAGS.Version,
      ],
    }),

    getDocumentVersion: build.query<
      VersionDto,
      { workspaceId: string; documentId: string; versionId: string }
    >({
      query: ({ workspaceId, documentId, versionId }) => ({
        url: `/workspaces/${encodeURIComponent(workspaceId)}/documents/${encodeURIComponent(documentId)}/versions/${encodeURIComponent(versionId)}`,
        method: "GET",
      }),
      providesTags: (_result, _error, { versionId }) => [{ type: API_TAGS.Version, id: versionId }],
    }),

    getVersionContent: build.query<
      VersionContentDto,
      { workspaceId: string; documentId: string; versionId: string }
    >({
      query: ({ workspaceId, documentId, versionId }) => ({
        url: `/workspaces/${encodeURIComponent(workspaceId)}/documents/${encodeURIComponent(documentId)}/versions/${encodeURIComponent(versionId)}/content`,
        method: "GET",
      }),
      providesTags: (_result, _error, { versionId }) => [
        { type: API_TAGS.Version, id: `CONTENT_${versionId}` },
      ],
    }),

    requestUploadUrl: build.mutation<
      UploadUrlResponse,
      { workspaceId: string; documentId: string; body: UploadUrlRequest }
    >({
      query: ({ workspaceId, documentId, body }) => ({
        url: `/workspaces/${encodeURIComponent(workspaceId)}/documents/${encodeURIComponent(documentId)}/versions/upload-url`,
        method: "POST",
        body,
      }),
    }),

    completeUpload: build.mutation<
      VersionDto,
      { workspaceId: string; documentId: string; body: CompleteUploadRequest }
    >({
      query: ({ workspaceId, documentId, body }) => ({
        url: `/workspaces/${encodeURIComponent(workspaceId)}/documents/${encodeURIComponent(documentId)}/versions`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, _error, { workspaceId, documentId }) => [
        { type: API_TAGS.Version, id: `DOCUMENT_${documentId}_LIST` },
        API_TAGS.Version,
        { type: API_TAGS.Document, id: documentId },
        { type: API_TAGS.Document, id: `WORKSPACE_${workspaceId}_LIST` },
        API_TAGS.Document,
        API_TAGS.Processing,
        API_TAGS.Dashboard,
      ],
    }),

    getVersionDownloadUrl: build.mutation<
      DownloadUrlResponse,
      { workspaceId: string; documentId: string; versionId: string }
    >({
      query: ({ workspaceId, documentId, versionId }) => ({
        url: `/workspaces/${encodeURIComponent(workspaceId)}/documents/${encodeURIComponent(documentId)}/versions/${encodeURIComponent(versionId)}/download-url`,
        method: "GET",
      }),
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetDocumentsQuery,
  useGetDocumentQuery,
  useCreateDocumentMutation,
  useUpdateDocumentMutation,
  useArchiveDocumentMutation,
  useUnarchiveDocumentMutation,
  useDeleteDocumentMutation,
  useGetDocumentVersionsQuery,
  useGetDocumentVersionQuery,
  useLazyGetDocumentVersionQuery,
  useGetVersionContentQuery,
  useRequestUploadUrlMutation,
  useCompleteUploadMutation,
  useGetVersionDownloadUrlMutation,
} = documentsApi;
