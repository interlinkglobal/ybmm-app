export type ContentPage =
  | "home"
  | "history"
  | "documents"
  | "leadership"
  | "programs";

export type CampusContent = {
  id: string;
  page: ContentPage;
  title: string;
  body: string;
  role: string;
  area: string;
  contact: string;
  starts_at: string | null;
  created_at: string;
};

export type CampusItem = {
  id: string;
  kind: "lost" | "found";
  title: string;
  body: string;
  contact: string;
  created_at: string;
};

export type CampusTicket = {
  id: string;
  reference_number: string;
  owner_id: string | null;
  student_email: string | null;
  type: string;
  subject: string;
  description: string;
  status: string;
  created_at: string;
};

export type CampusFunctions = {
  student_campus: { Args: never; Returns: string | null };
  join_student_campus: { Args: never; Returns: string };
  is_campus_admin: { Args: never; Returns: boolean };
  own_campus_items: { Args: never; Returns: string[] };
  read_campus_pdf: { Args: { p_id: string }; Returns: string | null };
  remove_campus_item: { Args: { p_id: string }; Returns: undefined };
  post_campus_item: {
    Args: {
      p_kind: string;
      p_title: string;
      p_body: string;
      p_contact: string;
    };
    Returns: undefined;
  };
  submit_campus_ticket: {
    Args: {
      p_id: string;
      p_type: string;
      p_subject: string;
      p_description: string;
    };
    Returns: string;
  };
  save_campus_content: {
    Args: {
      p_id: string | null;
      p_page: ContentPage;
      p_title: string;
      p_body: string;
      p_role: string;
      p_area: string;
      p_contact: string;
      p_starts_at: string | null;
      p_pdf: string | null;
    };
    Returns: string;
  };
};
