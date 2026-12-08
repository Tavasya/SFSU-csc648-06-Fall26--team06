using UnityEngine;

[RequireComponent(typeof(Rigidbody))]
public class AttendeeMovement : MonoBehaviour
{
    [SerializeField] private float newTargetRange = 5f;

    [Header("Speed")]
    [SerializeField] private float moveSpeed = 0.8f;
    [SerializeField] private float rotationSpeed = 200f;

    [Header("Obstacle Avoidance")]
    [SerializeField] private float arriveDistance = 0.5f;
    [SerializeField] private float stopDistance = 0.8f;
    [SerializeField] private float checkHeight = 0.5f;
    [SerializeField] private float checkRadius = 0.25f;
    [SerializeField] private LayerMask obstacleMask = 0; 

    private Rigidbody rb;
    private Vector3 targetPosition;

    void Start()
    {
        rb = GetComponent<Rigidbody>();
        PickNewTarget(Vector3.zero);
    }

    void FixedUpdate()
    {
        Vector3 toTarget = targetPosition - rb.position;
        toTarget.y = 0f;

        // Arrived
        if (toTarget.magnitude < arriveDistance)
        {
            PickNewTarget(Vector3.zero);
            return;
        }

        Vector3 forward = rb.rotation * Vector3.forward;
        bool blocked = IsBlocked(forward, stopDistance, out RaycastHit hit);

        if (blocked)
        {
            Vector3 wallNormal = hit.normal;
            wallNormal.y = 0f;
            wallNormal.Normalize();

            // repicks if curr target still points into the wall
            if (Vector3.Dot(toTarget.normalized, wallNormal) < 0.2f)
            {
                PickNewTarget(wallNormal);
                return;
            }
        }

        // turns toward target
        Quaternion look = Quaternion.LookRotation(toTarget.normalized, Vector3.up);
        rb.MoveRotation(Quaternion.RotateTowards(rb.rotation, look, rotationSpeed * Time.fixedDeltaTime));

        // walks in facing direction
        if (!blocked && Vector3.Angle(forward, toTarget) < 45f)
        {
            rb.MovePosition(rb.position + forward * moveSpeed * Time.fixedDeltaTime);
        }
    }

    bool IsBlocked(Vector3 dir, float distance, out RaycastHit hit)
    {
        Vector3 origin = rb.position + Vector3.up * checkHeight;
        return Physics.SphereCast(origin, checkRadius, dir, out hit, distance,
                                  obstacleMask, QueryTriggerInteraction.Ignore);
    }

    void PickNewTarget(Vector3 awayFromWall)
    {
        for (int i = 0; i < 8; i++)
        {
            Vector2 r = Random.insideUnitCircle.normalized;
            Vector3 dir = new Vector3(r.x, 0f, r.y);

            // if hit a wall only accept directions pointing away from it
            if (awayFromWall != Vector3.zero && Vector3.Dot(dir, awayFromWall) < 0.3f)
                continue;

            float dist = Random.Range(1.5f, newTargetRange);
            if (!IsBlocked(dir, dist + 0.3f, out _))
            {
                targetPosition = rb.position + dir * dist;
                return;
            }
        }

        // fallback is stepping away from the wall
        targetPosition = awayFromWall != Vector3.zero
            ? rb.position + awayFromWall * 1.5f
            : rb.position;
    }
}