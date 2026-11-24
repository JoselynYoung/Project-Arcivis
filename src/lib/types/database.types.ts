export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
	// Allows to automatically instantiate createClient with right options
	// instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
	__InternalSupabase: {
		PostgrestVersion: '14.5';
	};
	public: {
		Tables: {
			announcements: {
				Row: {
					body: string;
					id: string;
					title: string;
				};
				Insert: {
					body: string;
					id?: string;
					title: string;
				};
				Update: {
					body?: string;
					id?: string;
					title?: string;
				};
				Relationships: [];
			};
			attempts: {
				Row: {
					completed_at: string | null;
					content_id: string | null;
					generator_config: Json | null;
					id: string;
					score: number | null;
					user_id: string;
				};
				Insert: {
					completed_at?: string | null;
					content_id?: string | null;
					generator_config?: Json | null;
					id?: string;
					score?: number | null;
					user_id: string;
				};
				Update: {
					completed_at?: string | null;
					content_id?: string | null;
					generator_config?: Json | null;
					id?: string;
					score?: number | null;
					user_id?: string;
				};
				Relationships: [
					{
						foreignKeyName: 'attempts_content_id_fkey';
						columns: ['content_id'];
						isOneToOne: false;
						referencedRelation: 'content';
						referencedColumns: ['id'];
					},
					{
						foreignKeyName: 'attempts_user_id_fkey';
						columns: ['user_id'];
						isOneToOne: false;
						referencedRelation: 'profiles';
						referencedColumns: ['id'];
					}
				];
			};
			comments: {
				Row: {
					body: string;
					content_id: string;
					created_at: string;
					id: string;
					user_id: string;
				};
				Insert: {
					body: string;
					content_id: string;
					created_at?: string;
					id?: string;
					user_id: string;
				};
				Update: {
					body?: string;
					content_id?: string;
					created_at?: string;
					id?: string;
					user_id?: string;
				};
				Relationships: [
					{
						foreignKeyName: 'comments_content_id_fkey';
						columns: ['content_id'];
						isOneToOne: false;
						referencedRelation: 'content';
						referencedColumns: ['id'];
					},
					{
						foreignKeyName: 'comments_user_id_fkey';
						columns: ['user_id'];
						isOneToOne: false;
						referencedRelation: 'profiles';
						referencedColumns: ['id'];
					}
				];
			};
			bookmarks: {
				Row: {
					content_id: string;
					user_id: string;
				};
				Insert: {
					content_id: string;
					user_id: string;
				};
				Update: {
					content_id?: string;
					user_id?: string;
				};
				Relationships: [
					{
						foreignKeyName: 'bookmarks_content_id_fkey';
						columns: ['content_id'];
						isOneToOne: false;
						referencedRelation: 'content';
						referencedColumns: ['id'];
					},
					{
						foreignKeyName: 'bookmarks_user_id_fkey';
						columns: ['user_id'];
						isOneToOne: false;
						referencedRelation: 'profiles';
						referencedColumns: ['id'];
					}
				];
			};
			content: {
				Row: {
					author_id: string | null;
					body: Json | null;
					cover_image: string | null;
					created_at: string;
					description: string | null;
					editor_schema_version: number;
					id: string;
					status: string;
					subject_id: string | null;
					title: string;
					type: string;
					updated_at: string;
				};
				Insert: {
					author_id: string | null;
					body?: Json | null;
					cover_image?: string | null;
					created_at?: string;
					description?: string | null;
					editor_schema_version?: number;
					id?: string;
					status?: string;
					subject_id?: string | null;
					title: string;
					type: string;
					updated_at?: string;
				};
				Update: {
					author_id?: string | null;
					body?: Json | null;
					cover_image?: string | null;
					created_at?: string;
					description?: string | null;
					editor_schema_version?: number;
					id?: string;
					status?: string;
					subject_id?: string | null;
					title?: string;
					type?: string;
					updated_at?: string;
				};
				Relationships: [
					{
						foreignKeyName: 'content_author_id_fkey';
						columns: ['author_id'];
						isOneToOne: false;
						referencedRelation: 'profiles';
						referencedColumns: ['id'];
					},
					{
						foreignKeyName: 'content_subject_id_fkey';
						columns: ['subject_id'];
						isOneToOne: false;
						referencedRelation: 'subjects';
						referencedColumns: ['id'];
					}
				];
			};
			content_resources: {
				Row: {
					content_id: string;
					id: string;
					resource_type: string;
					url: string;
				};
				Insert: {
					content_id: string;
					id?: string;
					resource_type: string;
					url: string;
				};
				Update: {
					content_id?: string;
					id?: string;
					resource_type?: string;
					url?: string;
				};
				Relationships: [
					{
						foreignKeyName: 'content_resources_content_id_fkey';
						columns: ['content_id'];
						isOneToOne: false;
						referencedRelation: 'content';
						referencedColumns: ['id'];
					}
				];
			};
			content_tags: {
				Row: {
					content_id: string;
					tag_id: string;
				};
				Insert: {
					content_id: string;
					tag_id: string;
				};
				Update: {
					content_id?: string;
					tag_id?: string;
				};
				Relationships: [
					{
						foreignKeyName: 'content_tags_content_id_fkey';
						columns: ['content_id'];
						isOneToOne: false;
						referencedRelation: 'content';
						referencedColumns: ['id'];
					},
					{
						foreignKeyName: 'content_tags_tag_id_fkey';
						columns: ['tag_id'];
						isOneToOne: false;
						referencedRelation: 'tags';
						referencedColumns: ['id'];
					}
				];
			};
			content_view_events: {
				Row: {
					content_id: string;
					created_at: string;
					id: string;
					session_id: string | null;
					user_id: string | null;
				};
				Insert: {
					content_id: string;
					created_at?: string;
					id?: string;
					session_id?: string | null;
					user_id?: string | null;
				};
				Update: {
					content_id?: string;
					created_at?: string;
					id?: string;
					session_id?: string | null;
					user_id?: string | null;
				};
				Relationships: [
					{
						foreignKeyName: 'content_view_events_content_id_fkey';
						columns: ['content_id'];
						isOneToOne: false;
						referencedRelation: 'content';
						referencedColumns: ['id'];
					},
					{
						foreignKeyName: 'content_view_events_user_id_fkey';
						columns: ['user_id'];
						isOneToOne: false;
						referencedRelation: 'profiles';
						referencedColumns: ['id'];
					}
				];
			};
			profiles: {
				Row: {
					bio: string;
					created_at: string;
					id: string;
					name: string;
					role: string;
				};
				Insert: {
					bio?: string;
					created_at?: string;
					id: string;
					name: string;
					role?: string;
				};
				Update: {
					bio?: string;
					created_at?: string;
					id?: string;
					name?: string;
					role?: string;
				};
				Relationships: [];
			};
			question_bank: {
				Row: {
					author_id: string;
					correct_index: number;
					created_at: string;
					difficulty: string;
					explanation: string | null;
					id: string;
					options: Json;
					option_explanations: Json | null;
					status: string;
					stimulus_json: Json | null;
					subject_id: string | null;
					text: string;
					topic: string | null;
				};
				Insert: {
					author_id: string;
					correct_index: number;
					created_at?: string;
					difficulty: string;
					explanation?: string | null;
					id?: string;
					options: Json;
					option_explanations?: Json | null;
					status?: string;
					stimulus_json?: Json | null;
					subject_id?: string | null;
					text: string;
					topic?: string | null;
				};
				Update: {
					author_id?: string;
					correct_index?: number;
					created_at?: string;
					difficulty?: string;
					explanation?: string | null;
					id?: string;
					options?: Json;
					status?: string;
					stimulus_json?: Json | null;
					subject_id?: string | null;
					text?: string;
					topic?: string | null;
				};
				Relationships: [
					{
						foreignKeyName: 'question_bank_author_id_fkey';
						columns: ['author_id'];
						isOneToOne: false;
						referencedRelation: 'profiles';
						referencedColumns: ['id'];
					},
					{
						foreignKeyName: 'question_bank_subject_id_fkey';
						columns: ['subject_id'];
						isOneToOne: false;
						referencedRelation: 'subjects';
						referencedColumns: ['id'];
					}
				];
			};
			questions: {
				Row: {
					content_id: string;
					correct_index: number;
					difficulty: string | null;
					explanation: string | null;
					id: string;
					options: Json;
					text: string;
					topic: string | null;
				};
				Insert: {
					content_id: string;
					correct_index: number;
					difficulty?: string | null;
					explanation?: string | null;
					id?: string;
					options: Json;
					text: string;
					topic?: string | null;
				};
				Update: {
					content_id?: string;
					correct_index?: number;
					difficulty?: string | null;
					explanation?: string | null;
					id?: string;
					options?: Json;
					text?: string;
					topic?: string | null;
				};
				Relationships: [
					{
						foreignKeyName: 'questions_content_id_fkey';
						columns: ['content_id'];
						isOneToOne: false;
						referencedRelation: 'content';
						referencedColumns: ['id'];
					}
				];
			};
			reports: {
				Row: {
					content_id: string;
					created_at: string;
					id: string;
					reason: string;
					user_id: string;
				};
				Insert: {
					content_id: string;
					created_at?: string;
					id?: string;
					reason: string;
					user_id: string;
				};
				Update: {
					content_id?: string;
					created_at?: string;
					id?: string;
					reason?: string;
					user_id?: string;
				};
				Relationships: [
					{
						foreignKeyName: 'reports_content_id_fkey';
						columns: ['content_id'];
						isOneToOne: false;
						referencedRelation: 'content';
						referencedColumns: ['id'];
					},
					{
						foreignKeyName: 'reports_user_id_fkey';
						columns: ['user_id'];
						isOneToOne: false;
						referencedRelation: 'profiles';
						referencedColumns: ['id'];
					}
				];
			};
			revisions: {
				Row: {
					body: Json | null;
					content_id: string;
					created_at: string;
					editor_id: string | null;
					id: string;
					status: string;
					title: string;
				};
				Insert: {
					body?: Json | null;
					content_id: string;
					created_at?: string;
					editor_id?: string | null;
					id?: string;
					status: string;
					title: string;
				};
				Update: {
					body?: Json | null;
					content_id?: string;
					created_at?: string;
					editor_id?: string | null;
					id?: string;
					status?: string;
					title?: string;
				};
				Relationships: [
					{
						foreignKeyName: 'revisions_content_id_fkey';
						columns: ['content_id'];
						isOneToOne: false;
						referencedRelation: 'content';
						referencedColumns: ['id'];
					},
					{
						foreignKeyName: 'revisions_editor_id_fkey';
						columns: ['editor_id'];
						isOneToOne: false;
						referencedRelation: 'profiles';
						referencedColumns: ['id'];
					}
				];
			};
			review_notes: {
				Row: {
					content_id: string;
					created_at: string;
					decision: string;
					id: string;
					message: string;
					quote: string;
					reviewer_id: string | null;
				};
				Insert: {
					content_id: string;
					created_at?: string;
					decision: string;
					id?: string;
					message?: string;
					quote?: string;
					reviewer_id?: string | null;
				};
				Update: {
					content_id?: string;
					created_at?: string;
					decision?: string;
					id?: string;
					message?: string;
					quote?: string;
					reviewer_id?: string | null;
				};
				Relationships: [
					{
						foreignKeyName: 'review_notes_content_id_fkey';
						columns: ['content_id'];
						isOneToOne: false;
						referencedRelation: 'content';
						referencedColumns: ['id'];
					},
					{
						foreignKeyName: 'review_notes_reviewer_id_fkey';
						columns: ['reviewer_id'];
						isOneToOne: false;
						referencedRelation: 'profiles';
						referencedColumns: ['id'];
					}
				];
			};
			schedules: {
				Row: {
					event_date: string;
					id: string;
					title: string;
				};
				Insert: {
					event_date: string;
					id?: string;
					title: string;
				};
				Update: {
					event_date?: string;
					id?: string;
					title?: string;
				};
				Relationships: [];
			};
			subjects: {
				Row: {
					icon_name: string | null;
					id: string;
					name: string;
				};
				Insert: {
					icon_name?: string | null;
					id?: string;
					name: string;
				};
				Update: {
					icon_name?: string | null;
					id?: string;
					name?: string;
				};
				Relationships: [];
			};
			tags: {
				Row: {
					id: string;
					name: string;
					slug: string;
				};
				Insert: {
					id?: string;
					name: string;
					slug: string;
				};
				Update: {
					id?: string;
					name?: string;
					slug?: string;
				};
				Relationships: [];
			};
		};
		Views: {
			[_ in never]: never;
		};
		Functions: {
			get_article_view_counts: {
				Args: { content_ids?: string[] };
				Returns: {
					content_id: string;
					view_count: number;
				}[];
			};
			get_author_names: {
				Args: { ids: string[] };
				Returns: {
					id: string;
					name: string;
				}[];
			};
			grade_answer: {
				Args: { p_answer: number; p_question_id: string };
				Returns: Json;
			};
			get_practice_question_counts: {
				Args: Record<string, never>;
				Returns: {
					content_id: string;
					question_count: number;
				}[];
			};
			get_learning_view_counts: {
				Args: { content_ids?: string[] };
				Returns: {
					content_id: string;
					view_count: number;
				}[];
			};
			record_content_view: {
				Args: { anonymous_session_id?: string; target_content_id: string };
				Returns: boolean;
			};
			validate_content_body: {
				Args: { body: Json; content_id: string };
				Returns: undefined;
			};
			validate_editor_marks: { Args: { marks: Json }; Returns: undefined };
			validate_editor_node: {
				Args: { content_id: string; depth?: number; node: Json };
				Returns: undefined;
			};
		};
		Enums: {
			[_ in never]: never;
		};
		CompositeTypes: {
			[_ in never]: never;
		};
	};
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
	DefaultSchemaTableNameOrOptions extends
		| keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
		| { schema: keyof DatabaseWithoutInternals },
	TableName extends (DefaultSchemaTableNameOrOptions extends {
		schema: keyof DatabaseWithoutInternals;
	}
		? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
				DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
		: never) = never
> = DefaultSchemaTableNameOrOptions extends {
	schema: keyof DatabaseWithoutInternals;
}
	? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
			DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
			Row: infer R;
		}
		? R
		: never
	: DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
		? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
				Row: infer R;
			}
			? R
			: never
		: never;

export type TablesInsert<
	DefaultSchemaTableNameOrOptions extends
		keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
	TableName extends (DefaultSchemaTableNameOrOptions extends {
		schema: keyof DatabaseWithoutInternals;
	}
		? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
		: never) = never
> = DefaultSchemaTableNameOrOptions extends {
	schema: keyof DatabaseWithoutInternals;
}
	? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
			Insert: infer I;
		}
		? I
		: never
	: DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
		? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
				Insert: infer I;
			}
			? I
			: never
		: never;

export type TablesUpdate<
	DefaultSchemaTableNameOrOptions extends
		keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
	TableName extends (DefaultSchemaTableNameOrOptions extends {
		schema: keyof DatabaseWithoutInternals;
	}
		? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
		: never) = never
> = DefaultSchemaTableNameOrOptions extends {
	schema: keyof DatabaseWithoutInternals;
}
	? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
			Update: infer U;
		}
		? U
		: never
	: DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
		? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
				Update: infer U;
			}
			? U
			: never
		: never;

export type Enums<
	DefaultSchemaEnumNameOrOptions extends
		keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
	EnumName extends (DefaultSchemaEnumNameOrOptions extends {
		schema: keyof DatabaseWithoutInternals;
	}
		? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
		: never) = never
> = DefaultSchemaEnumNameOrOptions extends {
	schema: keyof DatabaseWithoutInternals;
}
	? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
	: DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
		? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
		: never;

export type CompositeTypes<
	PublicCompositeTypeNameOrOptions extends
		keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
	CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
		schema: keyof DatabaseWithoutInternals;
	}
		? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
		: never) = never
> = PublicCompositeTypeNameOrOptions extends {
	schema: keyof DatabaseWithoutInternals;
}
	? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
	: PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
		? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
		: never;

export const Constants = {
	public: {
		Enums: {}
	}
} as const;
