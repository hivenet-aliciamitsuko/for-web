import {
  Channel,
  Client,
  Emoji,
  Message,
  Server,
  ServerMember,
  ServerRole,
  User,
} from "@stoat/lib";
import { Accessor, createMemo } from "solid-js";

export interface AutoCompleteSearchSpace {
  users?: User[];
  members?: ServerMember[];
  channels?: Channel[];
  roles?: ServerRole[];
  emojis?: Emoji[];

  /**
   * Channel being composed in, where there is one
   *
   * Carried through so completions can be ranked by what is happening in this
   * conversation rather than by name alone.
   */
  channel?: Channel;
}

function generateSearchSpaceFrom(
  object: Client | Server | Channel | Message,
  client: Client,
): AutoCompleteSearchSpace {
  if (object instanceof Message) {
    if (object.channel) return generateSearchSpaceFrom(object.channel, client);
  } else if (object instanceof Channel) {
    if (object.server) {
      return {
        ...generateSearchSpaceFrom(object.server, client),
        channel: object,
        // without the permission only this server's emoji can be used
        emojis: object.havePermission("UseExternalEmojis")
          ? undefined
          : object.server.emojis,
      };
    }
    if (object.type === "Group" || object.type === "DirectMessage") {
      return {
        users: object.recipients,
        channel: object,
      };
    }
  } else if (object instanceof Server) {
    return {
      members: client.serverMembers.filter(
        (member) => member.id.server === object.id,
      ),
      channels: object.channels,
      roles: [...object.roles.values()],
    };
  }

  return {};
}

export function useSearchSpace(
  object: Accessor<Client | Server | Channel | Message>,
  client: Accessor<Client>,
): Accessor<AutoCompleteSearchSpace> {
  const memoised = createMemo(() =>
    generateSearchSpaceFrom(object(), client()),
  );

  return memoised;
}
